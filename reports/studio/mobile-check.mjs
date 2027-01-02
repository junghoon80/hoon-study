import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(3000)
 await p.setContent(await readFile(new URL('../hoon-studio.html',import.meta.url),'utf8'))
 const desk=p.locator('.desk'),click=k=>desk.locator('[data-do="'+k+'"]').first().click()
 const jump=i=>p.evaluate(i=>jump(i),i)
 await p.focus('.desk [data-do=A2]');await p.keyboard.press('Enter')
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'S1')
 await click('A4');await click('A5')
 assert.ok(await desk.locator('[data-do=undo]').isDisabled())
 await p.evaluate(()=>actions.undo())
 await click('finishSetup');await click('T1');await click('A6')
 assert.ok(await desk.locator('[data-do=logout]').isVisible())
 for(const width of [320,390]){
  await p.setViewportSize({width,height:844})
  for(const id of ['P1','S1','Q2']){
   await jump(id)
   const tabs=desk.locator('nav button')
   assert.deepEqual(await tabs.allTextContents(),id==='P1'?['홈','주간 학습','시험 결과','시험지','일정']:['홈','강의','문제집','AI 선생님','더보기'])
   const box=await tabs.evaluateAll(a=>a.map(e=>e.getBoundingClientRect()))
   assert.ok(box.every(r=>r.top===box[0].top&&r.bottom<=844&&r.top>740&&r.height>=44&&r.right<=width))
  }
 }
 await click('more');await p.locator('dialog [data-do=M1]').click()
 await p.fill('[data-field=search]','없는자료')
 assert.match(await desk.innerText(),/검색 결과가 없어요/)
 await click('clearSearch');assert.equal(await desk.locator('[data-do=material]:visible').count(),3)
 await click('E1');await p.fill('[data-field=newExam]','A');await click('M4');await click('toggle');await click('checkMask');await click('analyze')
 await p.waitForFunction(()=>state.job===2,null,{timeout:6500})
 await jump('M1');await click('E1');assert.equal(await p.inputValue('[data-field=newExam]'),'')
 await click('M4');await click('checkMask');assert.equal(await p.evaluate(()=>current),'M4')
 await click('toggle');await click('checkMask')
 let prompt=''
 p.once('dialog',async dialog=>{prompt=dialog.message();await dialog.dismiss()})
 await click('analyze');assert.match(prompt,/기존 시험 결과/);assert.equal(await p.evaluate(()=>state.exam),'A')
 await jump('S3');await p.fill('[data-field=eventTitle]','영어')
 p.once('dialog',async dialog=>{prompt=dialog.message();await dialog.dismiss()})
 await click('suggest');assert.match(prompt,/추천 일정/)
 assert.equal(await p.inputValue('[data-field=eventTitle]'),'영어')
 await jump('Q2');await p.fill('#answer0','abc');await click('grade')
 await p.waitForTimeout(2700)
 assert.ok(await p.locator('#error0').isVisible())
 await p.fill('#answer0','5');assert.ok(await p.locator('#error0').isHidden())
 console.log('모바일 메뉴와 입력·복구 확인')
}finally{await b.close()}
