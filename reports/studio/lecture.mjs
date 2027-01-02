import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
const file=name=>new URL('../'+name,import.meta.url).pathname
const images={}
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM||'/usr/bin/chromium'})
try{
const p=await b.newPage()
await p.setContent(await readFile(file('hoon-studio.html'),'utf8'))
for(const [d,w,h] of [[1,1180,820],[3,390,844],[0,844,390],[2,1920,1080]]){
 await p.setViewportSize({width:w,height:h})
 await p.evaluate(n=>{actions.device(n);jump('L2')},d)
 await p.locator('video').evaluate(async v=>{await v.play();v.pause();v.currentTime=9})
 await p.waitForTimeout(200)
 for(let j=0;j<2;j++){

 console.log(d,j,await p.locator('video').boundingBox())
 images[String(d)+j]=(await p.screenshot()).toString('base64')
 await p.locator('[data-do=toggleNotes]').click()
 }
}
const pic=n=>'<img src="data:image/png;base64,'+images[n]+'">'
const proof=(title,desc,n)=>'<section><h1>'+title+'</h1><p>'+desc+'</p><div><article>기본 · 강의 크게 보기'+pic(n+'0')+'</article><article>오른쪽 필기장 열기'+pic(n+'1')+'</article></div></section>'
await p.setContent('<style>@page{size:1800px 950px;margin:0}*{box-sizing:border-box}body{margin:0;color:#17365b;background:#edf2fa;font:22px sans-serif}section{padding:48px;break-after:page}h1{margin:0}p{margin:16px 0 32px}div{display:flex;gap:28px}article{flex:1;min-width:0;font-weight:bold}img{display:block;margin-top:14px;max-width:100%;max-height:650px;border-radius:14px}</style>'+proof('iPad Air 11형 · 가로 1180 × 820 CSS px','오른쪽 위에서 필기장을 열고 같은 자리에서 접어요. 전체 화면은 플레이어에서 선택해요.',1)+proof('웹 · 브라우저 창 1920 × 1080 CSS px 예시','창 너비에 맞춰 영상과 필기장 너비가 바뀌어요. 필기장을 열어도 재생 위치와 도구 위치를 유지해요.',2)+'<section><h1>iPhone 13 · 세로와 가로</h1><p>세로에서는 영상 아래에, 가로에서는 오른쪽에 필기장이 열려요.</p><div><article style="flex:0 0 375px">세로 390 × 844 CSS px · 필기'+pic('31')+'</article><article>가로 844 × 390 CSS px · 기본'+pic('00')+'</article><article>가로 · 필기'+pic('01')+'</article></div></section>')
await p.pdf({path:file('hoon-lecture-layouts.pdf'),printBackground:true,preferCSSPageSize:true})
}finally{await b.close()}
