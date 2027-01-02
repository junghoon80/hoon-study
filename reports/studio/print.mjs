import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM||'/usr/bin/chromium'})
const path=name=>new URL('../'+name,import.meta.url).pathname
try{
 const p=await b.newPage({viewport:{width:1600,height:1140}})
 await p.setContent(await readFile(path('hoon-studio.html'),'utf8'))
 const pdf=async name=>p.pdf({path:path(name),printBackground:true,preferCSSPageSize:true})
 await p.evaluate(()=>actions.mode('design'))
 await pdf('hoon-system.pdf')
 await p.evaluate(()=>{
  document.querySelector('#bar').remove()
  $('studio').remove()
  const css=document.createElement('style')
  css.textContent=`@page{size:2140px 1210px;margin:0}body{background:#eef2f7!important}section.proof{width:2140px;height:1210px;break-after:page;padding:38px 50px;overflow:hidden}section.proof:last-child{break-after:auto}.panes{display:flex;gap:24px;margin:22px 0}.proof small{font-size:1em}.holder{position:relative;overflow:hidden;height:930px;background:#e0e7f0;border-radius:15px}.holder .screen{position:absolute;transform-origin:top left;max-width:none}.proof h2{font-size:32px}.proof h3{margin:6px 0 14px;font-size:20px}.meta{font-size:19px;margin:12px 0}.screen .controls{display:flex}`
  document.head.appendChild(css)
  const sheets=ids.map((i,j)=>{
   state=initial();state.mask=true;state.job=i==='E3'?1:2
   if(!['Q2','Q4'].includes(i)){active().items.forEach((q,n)=>{q.value=n===0?'1':q.key;q.submitted=true})}
   if(['S1','P1','S3','P5','R6','P2'].includes(i)){
    const day=localDay()
    state.events=[{id:1,title:'수학 강의 듣기',target:'L2',date:day+'T16:30',author:'학생',done:true},{id:2,title:'틀린 문제 다시 풀기',target:'R1',date:day+'T20:00',author:'학생'}]
    state.complete=true;state.seconds=new Set(Array.from({length:45},(_,j)=>j))
    state.log=[{day,time:'16:30',kind:'강의 수강 완료',subject:'이차함수',detail:'90% 이상 시청'},{day,time:'16:45',kind:'첫 풀이',subject:'수학 · 이차함수',detail:'5문제 중 4개 정답',total:5,correct:4}]
   }
   role=+(roles(i)===1)
   const c=model[i],widths=[744,886,362]
   return '<section class="proof"><div class="line"><h2>'+label(i)+'</h2><b>HOON STUDY　　 '+['공통','학생','부모'][roles(i)+1]+'　/　'+c.kind+'　　 '+(j+1)+' / 72</b></div><p class="meta">'+c.intro+'</p><div class="panes">'+widths.map((w,index)=>'<div style="width:'+w+'px"><h3>'+devices[displayOrder[index]]+" CSS px"+'</h3><div class="holder">'+frame(i,displayOrder[index],true)+'</div></div>').join('')+'</div><div class="meta"><b>다음 화면　</b>'+[...new Set(c.out.map(([n])=>label(n)))].join('　·　')+'</div></section>'
  })
  document.body.innerHTML=sheets.join('')
  const layouts=[...document.querySelectorAll('.holder')].map(el=>[el,el.firstChild,Math.min(el.clientWidth/el.firstChild.offsetWidth,el.clientHeight/el.firstChild.offsetHeight)])
  for(const [el,app,ratio] of layouts){
   app.style.zoom=ratio*0.98
   app.style.left=(el.clientWidth-app.offsetWidth*ratio*0.98)/2/(ratio*0.98)+'px'
  }
 })
 await pdf('hoon-screens.pdf')
}finally{await b.close()}
