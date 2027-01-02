import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const p=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true})
 p.setDefaultTimeout(2500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(await readFile(new URL('../hoon-subjects.html',import.meta.url),'utf8'))
 const tap=(k,n)=>p.locator('.desk [data-do="'+k+'"]'+(n==null?'':'[data-arg="'+n+'"]')+':visible').first().tap()
 const key=[[0,1,0,'70%',null],[1,2,0,null,null],['1','2','6','2','18'],['14.4 km/h',1,'2.0 m/s','14.4',2],[0,1,'500명/km²','4',null],[1,'1876년',0,2,null]]
 let count=0
 for(const [k,answers] of key.entries()){
  await tap('labGo',k)
  for(const [i,a] of answers.entries()){
   await tap('labAt',i)
   if(k===1&&i===0){
    await tap('labCheck');assert.match(await p.innerText('#labError'),/끝까지/)
    await p.evaluate(()=>{const v=$('labSound');v.playbackRate=4;return v.play()})
    await p.waitForFunction(()=>labNow().items[0].heard)
   }
   if(k===3&&i===0){
    await p.fill('#labText','4kg');await tap('labCheck')
    assert.match(await p.innerText('#labError'),/단위/)
   }
   if(typeof a==='number')await tap('labPick',a)
   else if(a!==null||k!==1||i!==4)await p.fill('#labText',a||'The girl who sang is my friend.')
   await tap('labCheck')
   const q=await p.evaluate(()=>labNow().items[labNow().at])
   assert.ok(q.checked,[k,i])
   if(a!==null){assert.equal(q.correct,true,[k,i]);count++}
   else assert.equal(q.correct,undefined)
  }
 }
 assert.equal(count,25)
 for(const [k,value] of [[0,'42명'],[3,'20 m'],[4,'100 km²']]){
  await tap('labGo',k);await tap('labExtra')
  await p.fill('#extraAnswer',value);await p.locator('[data-do=checkExtra]').tap()
  assert.match(await p.innerText('#extraResult'),/정답이에요/)
  await p.locator('dialog [data-do=close]').tap()
 }
 for(const width of [390,820,1180]){
  await p.setViewportSize({width,height:820})
  for(let k=0;k<6;k++){
   await tap('labGo',k)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),[width,k])
  }
 }
 await tap('labGo',1);await tap('labAt',3);await tap('S1');await tap('labGo',1)
 assert.equal(await p.inputValue('#labText'),'The girl who sang is my friend.')
 await tap('labGo',3);await tap('labChange');await p.locator('dialog [data-do=labReset]').tap()
 await p.fill('#labText','6 m/s');await tap('labCheck')
 assert.equal(await p.evaluate(()=>labNow().items[0].correct),true)
 await tap('labExit');await tap('subject',3);await tap('practice','3-3')
 await p.fill('#answer0','10.0 m/s');await tap('grade')
 assert.ok(await p.evaluate(()=>current==='Q5'&&right(active().items[0])))
 assert.deepEqual(errors,[])
 console.log('30개 활동 확인 · 25개 채점 · 5개 점수 제외 · 음원, 단위, 초안 복귀, 기존 과학 채점 확인')
}finally{await browser.close()}
