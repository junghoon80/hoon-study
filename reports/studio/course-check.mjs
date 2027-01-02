import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const p=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.setDefaultTimeout(3000)
 await p.setContent(await readFile(new URL('../hoon-lecture.html',import.meta.url),'utf8'))
 const tap=(k,n)=>p.locator('[data-do="'+k+'"]'+(n===undefined?'':'[data-arg="'+n+'"]')+':visible').first().tap()
 await tap('beginCourse')
 await p.evaluate(()=>{document.querySelector('video').playbackRate=8})
 await p.waitForFunction(()=>state.drafts?.length>0&&state.drafts.length<30)
 await p.waitForFunction(()=>current==='L6',null,{timeout:12000})
 for(const count of [5,15,30]){
  await tap('courseSet',count)
  assert.equal(await p.evaluate(()=>new Set(active().items.map(q=>q.prompt)).size),count)
  await tap('courseMap')
  assert.equal(await p.locator('dialog [data-do=pickItem]').count(),count)
  await tap('pickItem',count-1)
  assert.equal(await p.evaluate(()=>state.focus),count-1)
  if(count!==30){await tap('L1');await tap('pickCourse')}
 }
 for(let n=0;n<30;n++){
  await tap('courseMap');await tap('pickItem',n)
  assert.equal(await p.locator('.desk .problem').count(),1)
  assert.equal(await p.evaluate(()=>state.focus),n)
 }
 await tap('courseMap');await tap('pickItem',23)
 const canvas=p.locator('#problem23 .scratch canvas')
 const rect=await canvas.boundingBox()
 await p.mouse.move(rect.x+60,rect.y+90);await p.mouse.down()
 await p.mouse.move(rect.x+130,rect.y+130,{steps:10});await p.mouse.up()
 await tap('paperPlus');await tap('paperDown')
 const snapshot=()=>p.evaluate(()=>{const q=active().items[state.focus];return [state.focus,q.scratch,q.paper]})
 const before=await snapshot()
 assert.equal(before[1].length,1)
 await tap('ask');await p.locator('#hint23').waitFor({state:'visible'})
 await tap('hideHint');await tap('flagItem')
 await tap('locate',24);assert.equal((await snapshot())[1].length,0)
 await tap('courseMap');await tap('courseMap','flag');await tap('pickItem',23)
 await tap('S1');await tap('resumeBook')
 assert.deepEqual(await snapshot(),before)
 await p.fill('#answer23','32')
 await tap('courseMap');await tap('courseMap','blank')
 assert.equal(await p.locator('dialog [data-do=pickItem]').count(),29)
 await tap('close');await tap('grade')
 assert.deepEqual(await p.evaluate(()=>[current,active().items.filter(q=>q.submitted&&right(q)).length]),['Q5',1])
 await tap('locate',0)
 assert.equal(await p.evaluate(()=>state.focus),0)
 await tap('Q1');await tap('practice','2-25')
 assert.equal(await p.evaluate(()=>active().items.length),25)
 assert.deepEqual(errors,[])
 console.log('5·15·30 선택, 30개 전부 이동, 필기·힌트·복귀, 별표와 미응답, 부분 채점, 25문항 통과')
}finally{await browser.close()}
