import {solve} from "./verify.mjs"
// Only exact, reviewed templates are eligible. Reworded free text stays on hold.
const editable=['question','answer','alternative','reason','source']
const same=(a,b)=>editable.every(k=>a[k]===b[k])
function normalized(s){return String(s).normalize('NFKC').replace(/[\s,]/g,'').toLowerCase()}
export function checkItem(r,d){
 const reasons=[]
 if(!d||editable.some(k=>typeof d[k]!=='string'||!d[k].trim()))return ['필수 항목 누락']
 if(d.source!==r.ref.source)reasons.push('출처 ID 불일치')
 if(d.question!==r.ref.question)reasons.push('발문과 검토 기준 불일치')
 if(normalized(d.answer)===normalized(d.alternative))reasons.push('선지 중복')
 if(!solve(r)||d.answer!==solve(r)||d.answer!==r.ref.answer)reasons.push('정답 불일치')
 if(d.alternative!==r.ref.alternative)reasons.push('오답 선지 재검토')
 if(d.reason!==r.ref.reason)reasons.push('해설 근거 재검토')
 return reasons
}
const stamp=r=>JSON.stringify([r.id,r.s,r.l,r.skill,r.material,r.evidence,r.ref])
const frozen=r=>Object.freeze({...r,ref:Object.freeze({...r.ref})})
export function bankEngine(input,saved={}){
 const rows=input.map(frozen),lookup=new Map(rows.map(r=>[r.id,r]))
 if(lookup.size!==rows.length)throw Error('중복 ID')
 const data={attempts:[],cases:[],changes:{},sessions:{},mistakes:{},...saved}
 const base=new Map()
 for(const r of rows){
  const seeded=!r.draft
  base.set(r.id,{v:1,d:{...(r.draft||r.ref)},status:seeded?'approved':'pending',stamp:stamp(r),log:[{event:seeded?'승인 예시 · 검토용 초기 데이터':'기기 내 AI 생성',v:1}]})
 }
 const get=id=>data.changes[id]||base.get(id)
 function eligible(id,v){
  const r=lookup.get(id),x=get(id)
  if(data.cases.some(c=>c.id===id&&c.v===x?.v&&c.state!=="reject"))return false
  if(!r||!x||x.status!=='approved'||(v!==undefined&&v!==x.v)||x.stamp!==stamp(r)||!same(x.d,r.ref)||checkItem(r,x.d).length)return false
  if(!data.changes[id])return !r.draft
  const last=x.log?.at(-1)
  return last?.event==='승인'&&last.v===x.v&&last.source&&last.content&&same(last.d,x.d)
 }
 function commit(id,action,input={}){
  const r=lookup.get(id),old=get(id)
  if(data.cases.some(c=>c.id===id&&c.v===old?.v&&(c.state==='open'||(c.state!=='reject'&&action==='approve'))))return false
  if(!r||old.status==='discarded'||old.v!==input.v)return false
  const x={...old},entry={at:new Date().toISOString(),v:x.v,comment:(input.comment||'').trim()}
  if(action==='edit'){
   if(!input.d||(same(old.d,input.d)&&!data.cases.some(c=>c.id===id&&c.v===old.v&&["rekey","both","void"].includes(c.state)))||!entry.comment||editable.some(k=>typeof input.d[k]!=='string'))return false
   x.v++;x.status='pending';x.d={...input.d};x.stamp=stamp(r)
   entry.v=x.v;entry.event='수정 · 다시 검토';entry.before={...old.d}
  }else if(action==='approve'){
   if(x.status!=='pending'||x.stamp!==stamp(r)||checkItem(r,x.d).length||!input.source||!input.content||!entry.comment)return false
   entry.event='승인';entry.source=true;entry.content=true;x.status='approved'
  }else if(action==='discard'){
   if(!entry.comment)return false
   entry.event='폐기';x.status='discarded'
  }else return false
  entry.d={...x.d};x.log=[...old.log,entry];data.changes[id]=x
  return true
 }
 function pool(s){
  const seen=new Set()
  return rows.filter(r=>{
   if(r.s!==s||!eligible(r.id))return false
   const key=normalized(r.material+'|'+r.ref.question)
   if(seen.has(key))return false
   seen.add(key);return true
  })
 }
 function plan(s,high,n,weak){
  if(![15,30].includes(n)||![0,1,2].includes(weak))throw Error('편성 조건 오류')
  const quota=(high?[3,5,7]:[7,5,3]).map(i=>i*n/15)
  const list=pool(s),missing=quota.map((q,l)=>Math.max(0,q-list.filter(r=>r.l===l).length))
  const chosen=[],used=new Map()
  // Prefer a previously missed concept and balance other skills within each level.
  const order=[1,0,2]
  for(const l of order){
   const bucket=list.filter(r=>r.l===l)
   for(let i=0;i<quota[l]&&bucket.length;i++){
    const target=[weak,(weak+1)%3,weak,(weak+2)%3][i%4]
    const rank=r=>(r.skill===target?0:100)+(used.get(r.group)||0)*8+(r.draft?-4:0)+(data.mistakes[r.id]? -2:0)
    bucket.sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id))
    const r=bucket.shift()
    chosen.push({id:r.id,v:get(r.id).v})
    used.set(r.group,(used.get(r.group)||0)+1)
   }
  }
  const refs=missing.some(Boolean)?[]:chosen.sort((a,b)=>lookup.get(a.id).l-lookup.get(b.id).l)
  return {s,high,n,weak,quota,missing,refs}
 }
 function valid(set){
  return !!set&&[15,30].includes(set.n)&&set.refs?.length===set.n&&new Set(set.refs.map(t=>t.id)).size===set.n&&set.refs.every(t=>Number.isInteger(t.v)&&eligible(t.id,t.v)&&lookup.get(t.id).s===set.s)
 }
 function start(s,high,n,weak){
  const set=plan(s,high,n,weak)
  if(!valid(set))return false
  data.sessions[s]={...set,cursor:0,answers:{}}
  return true
 }
 function answer(s,index,choice){
  const set=data.sessions[s]
  if(!valid(set)||!set.refs[index]||![0,1].includes(choice)||index in set.answers)return false
  const id=set.refs[index].id
  record(id,choice)
  set.answers[index]=choice
  if(choice!==correctIndex(id))data.mistakes[id]=true
  else delete data.mistakes[id]
  return true
 }
 function record(id,choice,user='me',key=correctIndex(id),options){
  const r=lookup.get(id),{v,d}=get(id)
  data.attempts.push({no:data.attempts.length+1,user,id,v,s:r.s,choice,key,at:new Date().toISOString(),
   material:r.material,question:d.question,source:d.source,options:options||[0,1].map(i=>i===correctIndex(id)?d.answer:d.alternative)})
 }
 if(!saved.attempts)for(const set of Object.values(data.sessions))if(valid(set)){
  for(const [i,choice] of Object.entries(set.answers))if(set.refs[i])record(set.refs[i].id,choice)
 }
 function weakSkill(s){
  const counts=[0,0,0]
  for(const id of Object.keys(data.mistakes)){
   const r=lookup.get(id)
   if(r?.s===s&&eligible(id))counts[r.skill]++
  }
  return counts.some(Boolean)?counts.indexOf(Math.max(...counts)):null
 }
 return {record,rows,lookup,data,get,eligible,commit,pool,plan,valid,start,answer,weakSkill}
}
export function correctIndex(id){
 return [...id].reduce((v,c)=>(v*31+c.charCodeAt(0))%997,11)%2
}
