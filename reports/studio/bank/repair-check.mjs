import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {catalog} from './catalog.mjs'
import {bankEngine,correctIndex,checkItem} from './engine.mjs'
import {change,seedRepair,matches,repairView,auditChoice,result} from './repair.mjs'
import {service} from './server.mjs'
const json=f=>JSON.parse(readFileSync(new URL('../../'+f+'.json',import.meta.url)))
const rows=catalog(json('bank/drafts')),assessment=json('recovery/assessment')
const review={note:'원자료 확인',confirmed:true}
const ok=assert.ok
for(let s=0;s<6;s++){
 const r=rows.find(r=>r.s===s&&r.draft)
 const [ref,,dual]=assessment.filter(t=>t.id.startsWith(r.id))
 assert.equal(auditChoice(r,ref),![3,4].includes(s))
 assert.equal(matches(s,r.ref.answer,[dual.a,dual.b]).length,2)
 ok(checkItem(r,{...r.ref,alternative:dual.a===r.ref.answer?dual.b:dual.a}).length)
 for(const action of ['void','rekey','reject','both']){
  const b=bankEngine(rows)
  seedRepair(b)
  const order=b.data.attempts.filter(a=>a.s===s)
  const a=order.at(-1),no=a.no
  if(action==='both'){
   a.id=r.id;a.material=r.material;a.question=r.ref.question;a.source=r.ref.source;a.options=[dual.a,dual.b]
  }
  const report={action:'report',note:'채점 확인',no}
  const verdict={action,no,...review}
  const initial=JSON.stringify(b.data.attempts)
  ok(b.start(s,false,15,1));ok(b.start(s,true,30,2))
  ok(!change(b,'student',s,{...report,no:order[2].no}))
  ok(!change(b,'student',s,{...report,note:'  '}))
  ok(change(b,'student',s,report));ok(!change(b,'student',s,report))
  ok(!b.eligible(a.id,a.v))
  ok(!change(b,'student',s,verdict));ok(!change(b,'parent',s,verdict))
  ok(!change(b,'review',s,{...verdict,confirmed:false}))
  if(action!=='both')ok(!change(b,'review',s,{...verdict,action:'both'}))
  ok(change(b,'review',s,verdict));ok(!change(b,'review',s,verdict))
  assert.equal(JSON.stringify(b.data.attempts),initial)
  assert.equal(result(b,a),action==='void'?null:action!=='reject')
  const stats=repairView(b,'parent',s)
  ok(stats.includes({void:'2 / 2',both:'3 / 3',rekey:'3 / 3',reject:'2 / 3'}[action]))
  ok(!stats.includes('1 / 1 →'))
  if(action==='both')continue
  assert.equal(b.eligible(a.id),action==='reject')
  assert.equal(Boolean(b.data.mistakes[a.id]),action==='reject')
  if(action==='rekey'){
   ok(b.data.otherMistakes.peer[a.id])
   for(const n of [15,30])for(const high of [true,false]){
    const plan=b.plan(s,high,n,b.weakSkill(s)??0)
    ok(b.valid(plan));ok(plan.refs.every(t=>t.id!==a.id))
   }
   ok(b.commit(a.id,'edit',{v:1,d:b.get(a.id).d,comment:'복구 재검토'}))
   ok(!b.eligible(a.id));ok(b.commit(a.id,'approve',{v:2,source:true,content:true,comment:'대조'}))
   ok(b.eligible(a.id,2));ok(!b.eligible(a.id,1));ok(result(b,a))
  }
 }
}
const file=mkdtempSync(tmpdir()+'/h-study-test-')+'/bank.json'
for(const restart of [false,true]){
 const {tokens,server}=service(file,true)
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
  let revision=0
  async function send(role,action,status=200,v=revision){
   const response=await fetch('http://127.0.0.1:'+server.address().port+'/api',{method:'POST',headers:{Authorization:'Bearer '+tokens[role]},body:JSON.stringify({s:2,tab:'ai',role:'review',revision:v,action})})
   assert.equal(response.status,status)
   const data=await response.json()
   if(status===200)revision=data.revision
   return data.html
  }
  await send('invalid',null,403)
  const html=await send('student')
  ok(!html.includes('독립 검토')&&!html.includes('최초 채점 기준'))
  if(restart){ok((await send('parent')).includes('2 / 3 → 3 / 3'));continue}
  const approval={...review,override:true,action:'approve',no:2}
  await send('student',approval,409);await send('parent',approval,409)
  await send('review',{...approval,action:'edit',no:1})
  await send('review',approval,409,0)
  ok((await send('review',approval)).includes('v2　승인'))
  await send('student',{action:'report',no:12,note:'채점 확인'})
  await send('review',{action:'rekey',no:12,...review})
  await send('student',{action:'start',n:30})
  await send('student',{action:'answer',no:0,n:1})
  await send('student',{action:'answer',no:0,n:0},409)
 }finally{await new Promise(resolve=>server.close(resolve))}
}
console.log('6 subjects × 4 decisions, version, eligibility, privacy, stale requests and restart OK')
