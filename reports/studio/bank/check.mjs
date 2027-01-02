import {bankEngine,checkItem,correctIndex} from './engine.mjs'
import {solve} from './verify.mjs'
import {catalog} from './catalog.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const drafts=JSON.parse(await readFile(new URL('../../bank/drafts.json',import.meta.url)))
const rows=catalog(drafts)
const bank=bankEngine(rows)
let runs=0,mutations=0
for(const r of rows){
 assert.equal(solve(r),r.ref.answer,r.id)
 assert.deepEqual(checkItem(r,r.ref),[])
 for(const key of ['answer','alternative','source','question','reason']){
  assert.ok(checkItem(r,{...r.ref,[key]:key==='alternative'?r.ref.answer:'잘못된 값'}).length);mutations++
 }
}
for(let s=0;s<6;s++){
 const ai=rows.find(r=>r.s===s&&r.draft)
 const id=ai.id
 assert.equal(bank.pool(s).length,54)
 assert.equal(bank.eligible(id),false)
 for(const high of [false,true])for(const n of [15,30])for(const weak of [0,1,2]){
  const p=bank.plan(s,high,n,weak)
  assert.ok(bank.valid(p));assert.equal(p.refs.length,n)
  const items=p.refs.map(t=>bank.lookup.get(t.id))
  assert.equal(new Set(items.map(r=>r.material+' '+r.ref.question)).size,n)
  assert.ok(items.every(r=>!r.draft&&r.s===s))
  const freq=field=>[0,1,2].map(i=>items.filter(r=>r[field]===i).length)
  assert.deepEqual(freq('l'),(high?[3,5,7]:[7,5,3]).map(i=>i*n/15))
  assert.ok(freq('skill')[weak]>n/3)
  assert.ok(bank.start(s,high,n,weak))
  const set=bank.data.sessions[s]
  for(const [index,t] of set.refs.entries()){
   assert.ok(bank.answer(s,index,correctIndex(t.id)))
   assert.ok(!bank.answer(s,index,1-correctIndex(t.id)))
  }
  runs++
 }
 const edit=d=>bank.commit(id,'edit',{d,v:bank.get(id).v,comment:'재검토'})
 const approve=(opts={})=>bank.commit(id,'approve',{v:bank.get(id).v,comment:'대조',content:true,source:true,...opts})
 if(checkItem(ai,ai.draft).length){assert.ok(!approve());assert.ok(edit(ai.ref))}
 for(const test of [{source:false},{content:false},{comment:' '},{v:0}])assert.ok(!approve(test))
 assert.ok(approve());assert.equal(bank.pool(s).length,55)
 assert.ok(bank.start(s,false,15,ai.skill))
 const set=bank.data.sessions[s]
 assert.ok(set.refs.some(t=>t.id===id))
 const stale=structuredClone(bank.data)
 stale.changes[id].d.reason='오염'
 assert.ok(!bankEngine(rows,stale).valid(set))
 assert.ok(edit({...ai.ref,source:'unknown'}));assert.ok(!approve());assert.ok(!bank.valid(set))
 assert.ok(!bank.answer(s,0,0))
 assert.ok(edit(ai.ref));assert.ok(approve());assert.ok(!bank.valid(set))
 assert.ok(bank.commit(id,'discard',{v:bank.get(id).v,comment:'폐기'}))
 assert.ok(!edit(ai.ref));assert.ok(!approve())
 for(const r of bank.pool(s).filter(r=>r.l===0).slice(0,5))bank.commit(r.id,'discard',{v:1,comment:'부족'})
 assert.equal(bank.plan(s,false,30,0).refs.length,0)
 assert.ok(!bank.start(s,false,30,0));assert.ok(bank.start(s,false,15,0))
}
console.log({references:rows.length,runs,mutations})
