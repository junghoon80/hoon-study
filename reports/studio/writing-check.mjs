import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const p=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true})
 p.setDefaultTimeout(2300)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(await readFile(new URL('../hoon-ipad.html',import.meta.url),'utf8'))
 const tap=k=>p.locator('.desk [data-do="'+k+'"]:visible').first().tap()
 const canvas=p.locator('#problem6 .scratch canvas')
 const snapshot=()=>p.evaluate(()=>{const q=active().items[6];return {ink:q.scratch,view:q.paper}})
 const stroke=async(y,dy)=>{
  const r=await canvas.boundingBox()
  await p.mouse.move(r.x+85,r.y+y);await p.mouse.down()
  await p.mouse.move(r.x+180,r.y+y+dy,{steps:10});await p.mouse.up()
 }
 await tap('resumeBook')
 const normal=await canvas.boundingBox()
 assert.ok(normal.height>=290&&normal.y+normal.height<=820)
 await stroke(190,20);await stroke(250,-10)
 await tap('paperPlus');await tap('paperMove');await stroke(210,-110);await tap('paperMove')
 const saved=await snapshot()
 assert.equal(saved.ink.length,27);assert.ok(saved.view.y>50)
 await tap('paperFull')
 assert.ok((await canvas.boundingBox()).height>normal.height+140)
 await tap('ask')
 assert.deepEqual(await snapshot(),saved)
 await p.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')})
 const issues=await p.evaluate(async()=>(await axe.run('.desk',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes[0].html]))
 assert.deepEqual(issues,[])
 await stroke(190,20)
 const edited=await snapshot()
 assert.equal(edited.ink.length,28)
 await tap('hideHint');await tap('paperFull')
 assert.deepEqual(await canvas.boundingBox(),normal)
 assert.deepEqual(await snapshot(),edited)
 await tap('paperMinus');await tap('paperPlus')
 assert.deepEqual(await snapshot(),edited)
 await tap('S1');await tap('resumeBook')
 assert.deepEqual(await snapshot(),edited)
 await tap('locate');await p.locator('.desk .gradebar [data-arg="6"]').tap()
 assert.deepEqual(await snapshot(),edited)
 assert.deepEqual(errors,[])
 console.log('iPad writing passed',normal,edited.view)
}finally{await browser.close()}
