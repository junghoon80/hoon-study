// Node + Playwright. The existing lesson-demo supplies the original local lecture and equation strokes.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=file=>fs.readFileSync(file,'utf8')
const chapters=JSON.parse(read('../lesson-demo/math.json').replace(/^\uFEFF/,''))
const clip=fs.readFileSync('../lesson-demo/math.mp4').toString('base64')
const html='../hoon-study-cinema.html',pdf='../hoon-study-cinema.pdf'
const write=thumbs=>fs.writeFileSync(html,read('shell.html').replace('/*CSS*/',()=>read('style.css')).replace('/*JS*/',()=>[
 'const chapters='+JSON.stringify(chapters)+', thumbs='+JSON.stringify(thumbs)+';',
 'const clip64="'+clip+'";',read('../lesson-demo/sketch.js'),read('player.js')
].join('\n')))
write([])
if(process.argv.includes('--draft'))process.exit(0)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1180,height:820}})
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(pathToFileURL(path.resolve(html)).href)
 await p.addStyleTag({content:'#comparison{display:none!important}#studio{--bar:0px!important}*{animation:none!important}'})
 const concepts=await p.evaluate(()=>variants)
 const screens=[],notes=[]
 for(let i=0;i<5;i++){
  await p.evaluate(i=>{setPad(false);renderVariant(i)},i)
  await p.waitForFunction(()=>$('clip').readyState>=2)
  await p.evaluate(async()=>{await document.fonts.ready})
  for(let j=0;j<2;j++){
   if(j)await p.evaluate(()=>setPad(true))
   await p.waitForTimeout(180)
   const h=await p.evaluate(()=>document.documentElement.scrollHeight)
   console.log('screen',i,j,'height',h)
   const frame=(await p.screenshot({quality:95,type:'jpeg',fullPage:true})).toString('base64')
   ;(j?notes:screens).push(frame)
  }
 }
 write(screens)
 if(!process.argv.includes("--html-only")){
 const pageStyle='@page{size:1500px 1210px;margin:0}*{box-sizing:border-box}body{font-family:"Segoe UI","Malgun Gothic",sans-serif;background:#f4f5f8;color:#172540;letter-spacing:-.7px;margin:0;-webkit-print-color-adjust:exact}section{break-after:page;width:1500px;height:1209px;padding:40px 50px}section:last-child{break-after:auto}header,footer{display:flex;align-items:center;gap:24px}header{height:70px}h1{margin:0;font-size:37px}header span{margin-left:auto;color:#48596e;font-size:22px}header b{padding:7px 18px;border-radius:12px;color:white;background:#253458;font-size:20px}header small{font-size:24px;font-weight:650;color:#536a97}img{width:1400px;height:973px;object-fit:contain;display:block;border-radius:13px;border:1px solid #dde0eb;margin:15px 0 19px}footer{font-size:22px;justify-content:space-between;line-height:1.6}footer small{font-size:18px;color:#505975}'
 const pages=concepts.flatMap(([who,name,desc],i)=>[screens[i],notes[i]].map((src,j)=>'<section><header><b>'+who+'</b><h1>'+name+'</h1><small>'+(j?'필기장 열기':'강의 보기')+'</small><span>Hoon Study　 /　'+String(i*2+j+1).padStart(2,'0')+' of 10</span></header><img src="data:image/jpeg;base64,'+src+'"><footer>'+desc+'<small>'+(i>2?'AGY 콘셉트　·　':'')+'Codex 제작</small></footer></section>'))
 await p.setContent('<!doctype html><html lang="ko"><meta charset="utf-8"><title>Hoon Study · 넓은 강의실 5종</title><style>'+pageStyle+'</style><body>'+pages.join('')+'</body></html>')
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 await p.pdf({path:pdf,printBackground:true,preferCSSPageSize:true})
 console.log('bytes',fs.statSync(html).size,fs.statSync(pdf).size)
 }
}finally{await browser.close()}

