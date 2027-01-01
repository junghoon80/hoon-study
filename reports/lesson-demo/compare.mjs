// Run with Node from the project directory to rebuild both portable deliverables.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const build=arg=>execFileSync(process.execPath,['build.mjs',...arg],{stdio:'inherit'})
const cache=fs.mkdtempSync(path.join(os.tmpdir(),'hoon-screen-'))
const shots=path.join(cache,'covers.json')
const browser=await chromium.launch({channel:'chrome'})
try {
build([])
const p=await browser.newPage({viewport:{width:1180,height:820}})
p.setDefaultTimeout(5000)
await p.goto(pathToFileURL(path.resolve('../hoon-study-lesson-studio.html')).href)
await p.addStyleTag({content:'#compare{display:none!important}#studio{--rest:100dvh!important}'})
const {a,n}=await p.evaluate(()=>({a:concepts,n:names}))
const notes=['오늘 할 일과 추천을 보고 공부를 시작하기 좋은 화면을 골라요.','강의, 시험지, 필기, 연습 문제를 얼마나 쉽게 찾을 수 있는지 비교해요.','영상의 크기와 필기 여백, 장면 선택 방식이 어떻게 다른지 살펴봐요.','막혔을 때만 힌트를 요청하고, 새 문제에 충분한 필기 공간이 있는지 확인해요.','이전 풀이를 겹쳐 보고 틀린 지점과 관련된 강의로 돌아가요.','이번 주 학습량을 보고 다시 풀 문제가 추천된 이유를 확인해요.']
const pages=[],covers=[]
for(let j=0;j<6;j++){
 let cards=''
 for(let i=0;i<4;i++){
  await p.evaluate(([i,j])=>{render(i,j)},[i,j])
  if(j===2)await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  let height=await p.evaluate(()=>document.documentElement.scrollHeight)
  const image=await p.screenshot({type:'jpeg',quality:91,fullPage:true})
  if(j===2)covers.push(image.toString('base64'))
  if(height>835)console.log('tall',i,j,height)
  cards+='<article><h2><em>'+a[i][0]+'</em>'+a[i][1]+'</h2><img src="data:image/jpeg;base64,'+image.toString('base64')+'"></article>'
 }
 pages.push('<section><header><strong>Hoon Study</strong><h1>'+n[j]+'</h1><p>'+notes[j]+'</p><b>0'+(j+1)+' / 06</b></header><main>'+cards+'</main><footer>Codex 01–03　기획·제작 Codex　　　 AGY 01　콘셉트 AGY · 제작 Codex　　　/　　　학습 기록은 가상 예시예요.</footer></section>')
}
fs.writeFileSync(shots,JSON.stringify(covers))
build([shots])
await p.setContent('<!doctype html><html lang="ko"><meta charset="utf-8"><title>Hoon Study · iPad 24개 화면 비교</title><style>@page{size:2500px 1980px;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI","Malgun Gothic",sans-serif;background:#f2f3f8;color:#22243c;-webkit-print-color-adjust:exact}section{width:2500px;height:1978px;padding:25px 50px;break-after:page}section:last-child{break-after:auto}header{display:flex;align-items:center;gap:40px;height:90px}strong{font-size:38px;color:#5235ac}h1{font-size:48px;margin:0}header b{font-size:28px;margin-left:auto}p,footer{font-size:27px;color:#4f566d}main{display:grid;grid-template-columns:1fr 1fr;gap:16px 34px}article{height:875px}h2{font-size:30px;display:flex;align-items:center;margin:0;gap:20px;height:55px}em{font-size:23px;border-radius:8px;background:#e5e0fc;color:#453093;padding:5px 13px;font-style:normal}article:last-child em{background:#ffe7c6;color:#8f3e18}img{width:1180px;height:820px;display:block;object-fit:contain;background:#fff;border-radius:13px;border:1px solid #cccfd9}footer{margin-top:21px;font-size:23px}</style><body>'+pages.join('')+'</body></html>')
await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
await p.pdf({path:'../hoon-study-24-screens.pdf',preferCSSPageSize:true,printBackground:true})
}finally{await browser.close();if(fs.existsSync(shots))fs.unlinkSync(shots);fs.rmdirSync(cache)}

