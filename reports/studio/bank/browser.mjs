import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const html=await readFile(new URL('../../hoon-bank.html',import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try{
 const ctx=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true})
 const errors=[]
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
 ctx.setDefaultTimeout(3000)
 await ctx.route('https://local.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
 const p=await ctx.newPage(),q=await ctx.newPage()
 const tap=(p,k,a)=>p.locator('[data-act="'+k+'"]'+(a==null?'':'[data-n="'+a+'"]')+':visible').first().tap()
 await p.goto('https://local.test/')
 await q.goto('https://local.test/#student-2')
 assert.equal(await q.locator('[data-act=review]').count(),0)
 await tap(p,'subject',2)
 assert.ok(await p.locator('[data-act=approve]').isDisabled())
 await tap(p,'edit');await tap(p,'reference');await tap(p,'commit')
 await tap(p,'source');await tap(p,'sourceAccept')
 assert.ok(await p.locator('[data-act=approve]').isDisabled())
 await p.locator('#contentOK').check()
 if(await p.locator('#override').count())await p.locator('#override').check()
 await tap(p,'approve');await tap(p,'commit')
 assert.ok(await p.locator('#warning').innerText())
 await p.fill('#comment','검산 완료');await tap(p,'commit')
 await q.waitForFunction(()=>bank.eligible('MA-AI'))
 await tap(q,'start')
 assert.ok(await q.evaluate(()=>bank.data.sessions[2].refs.some(t=>t.id==='MA-AI')))
 await tap(q,'answer',0)
 await q.reload();await tap(q,'resume')
 assert.equal(await q.evaluate(()=>bank.data.sessions[2].answers[0]),0)
 await tap(p,'filter','approved');await tap(p,'select','MA-AI');await tap(p,'discard')
 await p.fill('#comment','재검토');await tap(p,'commit')
 await q.waitForFunction(()=>mode==='plan'&&!bank.eligible('MA-AI'))
 assert.equal(await q.locator('[data-act=resume]').count(),0)
 for(const w of [390,820,1180,1366]){
  await p.setViewportSize({width:w,height:820})
  for(const k of ['review','plan']){
   await tap(p,k)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' '+k)
  }
 }
 assert.deepEqual(errors,[])
 console.log('student mode, required comments, reload, live withdrawal, 4 widths OK')
}finally{await browser.close()}
