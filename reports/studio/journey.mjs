import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=name=>new URL('../'+name,import.meta.url)
const html=await readFile(file('hoon-studio.html'),'utf8')
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM||'/usr/bin/chromium'})
const screens=[]
async function day(width,height,title){
 const p=await browser.newPage({viewport:{width,height},locale:'ko-KR',timezoneId:'Asia/Seoul'})
 p.setDefaultTimeout(5500)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 const time=(t,date='12')=>p.clock.setFixedTime(new Date('2027-04-'+date+'T'+t+':00+09:00'))
 await time('07:20')
 await p.setContent(html)
 const desk=p.locator('.desk')
 const button=k=>desk.locator('[data-do="'+k+'"]').first()
 const click=async(...keys)=>{for(const k of keys)await button(k).click()}
 const check=async pattern=>assert.match(await desk.innerText(),pattern)
 const capture=async(label,focus='.screen')=>{
  await p.locator('#toast').filter({hasText:/.+/}).waitFor({state:'hidden'})
  await desk.locator(focus).first().evaluate(el=>el.scrollIntoView({block:'start'}))
  assert.ok(await desk.evaluate(el=>el.scrollWidth<=el.clientWidth+2))
  const img=await p.screenshot({type:'jpeg',quality:86})
  if(width>=1000||width===390)screens.push({title,label,img:img.toString('base64')})
 }
 const login=parent=>click('A2',parent?'P1':'S1')
 const exit=async parent=>{
  await click(parent?'P6':'T1','A6')
  if(await button('T4').count())await click('T4','sync')
  await click('logout');await check(/Google로 계속하기/)
 }
 const setEvent=async (hour,task,target)=>{
  await desk.locator('[data-field=eventTitle]').fill(task)
  await desk.locator('[data-field=when]').fill('2027-04-12T'+hour)
  await desk.locator('[data-field=target]').selectOption(target)
  await click('saveEvent')
 }
 const write=async (sel)=>{
  const c=desk.locator(sel).first()
  await c.evaluate(el=>el.scrollIntoView({block:'center'}))
  const box=await c.boundingBox()
  const scale=Math.min(6,box.height/14)
  for(const [i,[x,y]] of [[6,0],[1,0],[0,5],[2,4],[5,4],[7,6],[7,8],[5,10],[2,10],[0,9]].entries()){
   await p.mouse.move(box.x+25+x*scale,box.y+8+y*scale);if(!i)await p.mouse.down()
  }
  await p.mouse.up()
 }
 const fill=async vals=>{for(const [n,v] of vals.entries())if(v!=null)await p.locator('#answer'+n).fill(String(v))}
 await p.locator('[data-do=walkthrough]').click();await p.locator('dialog [data-do=close]').click()
 await login(false);await click('S3')
 await setEvent('16:30','수학 강의 듣기','L2')
 await setEvent('20:00','틀린 문제 다시 풀기','R1')
 await click('S1');await check(/오늘 일정.*0 \/ 2/)
 await capture('07:20　학생이 오늘 할 두 가지를 정해요')
 await exit(false)
 await time('16:30');await login(false);await click('startEvent')
 await desk.locator('video').evaluate(v=>{v.playbackRate=8;return v.play()})
 await click('toggleNotes','mark')
 await write('canvas.ink')
 await p.waitForFunction(()=>document.querySelector('video').currentTime>=8)
 await capture('16:30　강의를 보면서 북마크와 필기를 남겨요','.lectureBar')
 await p.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:14000})
 await check(/수강 완료/);await click('L6','practice')
 await time('16:45')
 if(width===1180){await write('[data-writing=ink]');assert.equal(await p.locator('#answer0').inputValue(),'5')}
 else await fill([5])
 await fill([null,11]);await click('S1');await check(/채점 전 2개/)
 await click('resumeBook');assert.equal(await p.locator('#answer1').inputValue(),'11')
 await fill([null,null,19,4,14]);await click('grade');await check(/4 \/ 5/)
 await capture('16:45　다섯 문제를 한꺼번에 채점하고 오답을 확인해요')
 await exit(false)
 await time('18:10');await login(true);await check(/1 \/ 2 완료/);await check(/5문제 중 4개 정답/)
 await check(/복습하지 않은 오답이 1개/)
 await capture('18:10　부모가 아직 남은 복습 한 건을 확인해요')
 await exit(true)
 await time('20:00');await login(false);await click('startEvent','openWrong')
 await desk.locator('[data-reason]').fill('내 풀이 메모 · 꼭짓점을 빼먹었어요')
 await click('ask');await desk.locator('[data-arg=why]').click();await check(/꼭짓점에서/)
 await capture('20:00　틀린 이유를 AI 선생님에게 물어봐요')
 await time('20:12');await click('similar');await fill([6,8,10]);await click('grade')
 await check(/원래 오답까지 복습 완료/);await click('S1');await check(/2 \/ 2 완료/)
 await exit(false)
 await time('21:00');await login(true);await check(/3문제 중 3개 정답/);await check(/2 \/ 2 완료/)
 assert.doesNotMatch(await desk.innerText(),/내 풀이 메모/)
 await capture('21:00　부모가 첫 풀이와 유사 문제 결과를 비교해요')
 await click('P2');await check(/정답 7개/);assert.doesNotMatch(await desk.innerText(),/내 풀이 메모/)
 await click('P5','suggest','saveEvent');await check(/내일 19:00/)
 await exit(true);await time('21:10');await login(false);await check(/내일 19:00/);await check(/부모 등록/)
 await capture('21:10　학생이 부모가 추가한 내일 일정을 확인해요')
 await exit(false)
 await time('07:20','13');await login(false);await check(/0 \/ 1 완료/);await check(width===1180?/오늘 기록 없음/:/채점하면 여기에/)
 await exit(false);assert.deepEqual(errors,[]);console.log(title,'하루 동선과 다음 날 확인 완료')
 await p.close()
}
try{
 if(process.argv.includes('--landscape'))await day(844,390,'폰 가로')
 else{
  await Promise.all([day(1180,820,'iPad 11형 가로'),day(1440,900,'웹'),day(390,844,'폰 세로')])
  const p=await browser.newPage()
  const pages=screens.filter(s=>s.title==='웹').map(({label},index)=>{
   const imgs=['iPad 11형 가로','웹','폰 세로'].map(title=>screens.find(s=>s.title===title&&s.label===label))
   return '<section><small>HOON STUDY　 /　 2027. 04. 12　　가상 학습일　 ·　 '+(index+1)+' / 7</small><h1>'+label+'</h1><main>'+imgs.map(({title,img})=>'<article><h2>'+title+'</h2><img src="data:image/jpeg;base64,'+img+'"></article>').join('')+'</main><footer>예시 계정으로 실행한 브라우저 화면이에요. 시간은 시나리오에 맞췄고 강의는 8배속으로 검증했어요.</footer></section>'
  })
  await p.setContent('<meta charset="utf-8"><style>@page{size:2180px 1030px;margin:0}body{font:22px sans-serif;color:#123257;background:#edf3f9;margin:0}section{padding:45px;break-after:page}main{display:grid;grid-template-columns:800px 925px 313px;gap:26px;height:755px}h1{font-size:39px;margin:14px 0}h2{font-size:24px}img{width:100%;border-radius:12px}footer,small{font-size:19px;color:#435879}</style>'+pages.join(''))
  await p.pdf({path:file('hoon-day.pdf').pathname,printBackground:true,preferCSSPageSize:true})
 }
}finally{await browser.close()}
