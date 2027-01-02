import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const p=await b.newPage({viewport:{width:1180,height:820},hasTouch:true})
 p.setDefaultTimeout(2400)
 await p.setContent(await readFile(new URL('../hoon-studio.html',import.meta.url),'utf8'))
 const click=(k,n='')=>p.locator('.desk [data-do="'+k+'"]'+(n===''?'':'[data-arg="'+n+'"]')).first().tap()
 await click('A2');await click('S1')
 await p.evaluate(()=>startSet(2,10))
 await click('locate',6)
 const canvas=p.locator('#problem6 .scratch canvas')
 const write=async()=>{
  const r=await canvas.boundingBox()
  await p.mouse.move(r.x+60,r.y+40);await p.mouse.down();await p.mouse.move(r.x+120,r.y+65,{steps:8});await p.mouse.up()
 }
 await write();await click('S1')
 assert.match(await p.innerText('.desk'),/7번 이어 풀기/)
 await click('resumeBook')
 assert.ok(await canvas.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 const before=await canvas.boundingBox()
 await click('ask',6)
 assert.ok(await p.locator('#hint6').isVisible())
 assert.deepEqual(await canvas.boundingBox(),before)
 await write();await click('hideHint',6)
 assert.deepEqual(await canvas.boundingBox(),before)
 assert.equal(await p.evaluate(()=>active().items[6].scratch.length),2)
 await click('S1');await click('resumeBook')
 assert.equal(await p.evaluate(()=>state.focus),6)
 assert.equal(await p.locator('.problem:visible').count(),1)
 await click('locate',1)
 assert.ok(await p.locator('#problem1').isVisible())
 await click('studyMode')
 assert.equal(await p.locator('.problem:visible').count(),10)
 await click('S1');await click('resumeBook')
 assert.equal(await p.evaluate(()=>active().items[6].scratch.length),2)
 console.log('7번 필기 복귀, 힌트와 동시 필기, 위치 유지 확인')
}finally{await b.close()}
