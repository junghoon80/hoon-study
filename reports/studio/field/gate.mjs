import {scan,sources,pack} from './validate.mjs'
import {additions,input} from './extensions.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const load=k=>JSON.parse(readFileSync(new URL('../../dual/'+k+'.json',import.meta.url)))
const refs=load('references'),draft=load('numeric')
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
function reviews(name){
 const a=load(name+'-apple'),b=load(name+'-qwen').answers
 return load(name).map(q=>({q,models:[a,b].map(list=>{
  const found=list.filter(t=>t.id===q.id)
  if(found.length!==1)return {}
  const t=found[0],opts=t.choices||[t.a,t.b]
  if(t.question!==q.question||t.material!==q.material||JSON.stringify(opts)!==JSON.stringify(q.choices))return {}
  return {answer:opts[['A','B'].indexOf(t.verdict)]||null,detail:t.error||t.evidence||t.raw,status:t.verdict||'error'}
 })}))
}
const before=reviews('blind'),after=reviews('supported'),again=reviews('recheck')
const flagged={175:'Apple 근거에서 폐지 주체와 대상을 혼동해요.',126:'Qwen이 판정 근거를 생략했어요.'}
export function correct(t,value){
 const result=t.type==='그래프'?(t.y-t.x)/2+' m/s':(t.q.includes('이동 거리')?Math.abs(t.x*t.y):t.x*t.y)+' m'
 return {value:result,repaired:value.trim().replaceAll('−','-')!==result}
}
export const audit=[...scan().filter(t=>t.disputed),...additions].map(t=>{
 const ref=refs[t.id]||{...refs[99],rule:t.rule,expected:correct(t,'').value}
 const find=items=>items.find(v=>v.q.id===String(t.id))
 const numeric=draft[t.id]
 return {t,source:sources[t.lecture],ref,blind:find(before),review:find(after),retry:find(again),numeric,fix:numeric&&correct(t,numeric.value),flag:flagged[t.id]}
})
export const signatures=Object.fromEntries(audit.map(r=>[r.t.id,hash(r)]))
export function failures(r,locked){
 const {t,review,ref,flag}=r
 const errors=[]
 if(hash(r)!==locked[t.id])errors.push('변경 후 재검토')
 if(!ref?.url||!ref?.rule||t.a!==ref.expected||!t.note||!t.start||!t.why||t.a===t.b)errors.push('근거 불일치')
 if(t.type&&(!r.fix||r.fix.value!==t.a||JSON.stringify(input(t))!==JSON.stringify(review?.q)))errors.push('재계산 실패')
 if(review?.models.length!==2||review.q.question!==(t.type?input(t).question:t.q))errors.push('검토 누락')
 else review.models.forEach((m,i)=>{
  if(!m.answer||m.answer!==t.a||!m.detail)errors.push((i?'Qwen':'Apple')+' '+(m.answer?'오답':m.status||'누락'))
 })
 if(t.type&&(!r.retry||JSON.stringify(r.retry.q)!==JSON.stringify(input(t))||r.retry.models.length!==2||r.retry.models.some(m=>m.answer!==t.a||!m.detail)))errors.push('수정 후 재검토 불일치')
 if(flag)errors.push(flag)
 return errors
}
export function publish(){
 const lock=load('checked')
 const rows=[...scan(),...additions].map(t=>{
  const r=audit.find(v=>v.t.id===t.id)
  if(!r)return t
  const errors=[...t.errors.filter(e=>e!=='독립 검토 불일치'),...failures(r,lock)]
  return {...t,errors,decision:errors.join(' · ')||'근거 대조 통과'}
 })
 const approved=rows.filter(t=>!t.errors.length)
 const sets=Array.from({length:6},(_,s)=>Object.fromEntries([15,30,6].map(n=>[n,(n===6?approved.filter(t=>t.type&&+t.lecture[0]===s):pack(approved.filter(t=>!t.type),s,n)).map(t=>t.id)])))
 return {rows,approved,sets}
}
