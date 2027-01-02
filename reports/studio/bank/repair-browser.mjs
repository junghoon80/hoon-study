import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const ctx=await browser.newContext({viewport:{width:1180,height:820}})
 const errors=[]
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
 ctx.setDefaultTimeout(3000)
 await ctx.route('https://test.local/**',route=>route.fulfill({contentType:'text/html',body:readFileSync(new URL('../../'+new URL(route.request().url()).pathname.slice(1),import.meta.url))}))
 const p=await ctx.newPage()
 const click=a=>p.locator('[data-r='+a+']').first().click()
 await p.goto('https://test.local/hoon-cross.html')
 assert.match(await p.innerText('main'),/Qwen 독립 검토/)
 for(const width of [1180,820,390]){
  await p.setViewportSize({width,height:820})
  for(let i=0;i<6;i++){
   await p.locator('[data-r=subject]').nth(i).click()
   await p.locator('[data-r=pick]').last().click()
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  }
 }
 await p.setViewportSize({width:1180,height:820})
 await p.goto('https://test.local/hoon-recovery.html')
 await p.fill('#reason','오류 신고')
 await click('report');await click('review')
 await p.check('#confirmed');await p.fill('#reason','정답 검산 완료')
 await click('rekey');await click('parent')
 assert.equal(await p.textContent('#score'),'3 / 3')
 await p.reload();assert.equal(await p.textContent('#miss'),'오답 0개')
 await p.goto('https://test.local/hoon-bank.html#student-2')
 await click('student');await p.locator('[data-r=start]').first().click()
 await p.locator('[data-r=answer]').first().click()
 await p.fill('#reason','오류 신고');await click('report')
 const w=await ctx.newPage()
 await w.goto('https://test.local/hoon-studio.html')
 await w.evaluate(()=>{role=1;jump('P2')})
 await w.getByText(/검토 중 1건/).first().waitFor()
 const r=await ctx.newPage()
 await r.goto('https://test.local/hoon-bank.html#review-2')
 await r.click('[data-r=review]');await r.fill('#reason','문항 오류 확인');await r.check('#confirmed');await r.click('[data-r=void]')
 await w.getByText(/정답 0 \/ 0.*정정 반영 1건/).first().waitFor()
 await w.locator('.desk [data-do=bankReport]').first().waitFor()
 assert.equal(await p.textContent('#grade'),'채점 제외')
 assert.deepEqual(errors,[])
 console.log('demo, student submission, quarantine, live weekly parent update, void OK')
}finally{await browser.close()}
