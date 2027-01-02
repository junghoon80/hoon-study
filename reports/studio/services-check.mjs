import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.HOON_CHROMIUM})
try {
 const p=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(3000)
 await p.setContent(await readFile(new URL('../hoon-services.html',import.meta.url),'utf8'))
 const click=(key,arg)=>p.locator('[data-do="'+key+'"]'+(arg===undefined?'':'[data-arg="'+arg+'"]')+':visible').last().tap()
 const count=()=>p.evaluate(()=>active().items.length)
 await click('provider',0);await click('services')
 assert.equal(await p.evaluate(()=>!!state.links?.[0]),false)
 await click('provider',0);await click('confirmLink',0)
 await click('linkedClass');await click('adaptiveSet',15)
 assert.equal(await count(),15)
 assert.equal(await p.evaluate(()=>active().items.some(q=>q.source==='판서 유형 변형')),false)
 await click('T1');await click('services');await click('profile',90);await click('boardOpt')
 await click('linkedClass');await click('boardReview');await click('linkedClass');await click('adaptiveSet',30)
 assert.equal(await count(),30)
 await click('courseMap');await click('pickItem',29)
 assert.equal(await p.evaluate(()=>active().items[29].source),'판서 유형 변형')
 await click('ask');await p.locator('#hint29').waitFor({state:'visible'});await click('hideHint')
 await p.fill('#answer29',String(await p.evaluate(()=>active().items[29].answer)))
 await click('grade')
 assert.equal(await p.evaluate(()=>right(active().items[29])),true)
 await click('L1');await click('services');await click('provider',0);await click('confirmLink',0)
 assert.deepEqual(await p.evaluate(()=>[state.links[0],state.board,active().items.length]),[false,false,30])
 assert.deepEqual(errors,[])
 console.log('연결 취소·확인, 수준 변경, 판서 선택, 15·30문항, 30번 힌트와 채점, 해제 확인')
}finally{await browser.close()}
