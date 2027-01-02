import {proofValid} from './quality-evidence.mjs'
import {briefs,replacement} from './quality-tasks.mjs'
import {quantity} from './cross.mjs'

// Parse only supported Korean question forms. Never infer a missing condition from the key.
export function readAnswer(q){
 let m
 if((m=q.match(/응답자 (\d+)명 중 (\d+)명이 찬성했다/)))return +m[2]<=+m[1]?m[2]+'명':null
 if(/이용자 \d+명 중 \d+명이.*전교생 과반/.test(q))return '단정할 수 없다'
 if(/늘려야 한다\. .*학생이 \d+명이다.*주장/.test(q))return '첫 번째 문장'
 if(/uncle, ___ teaches/.test(q))return 'who'
 if(/watch, ___ stopped/.test(q))return 'which'
 if(/author ___ novel won/.test(q))return 'whose'
 if((m=q.match(/x² − (\d+)x \+ (\d+)/))){
  const h=+m[1]/2
  if(q.includes('대칭축'))return String(h)
  if(q.includes('교점'))return String(Math.sign(h*h-Number(m[2]))+1)
 }
 if((m=q.match(/\(x − \d+\)² \+ (\d+)의 최솟값/)))return m[1]
 if((m=q.match(/(\d+) m를 (\d+)초에.*km\/h/))&&+m[2])return +m[1]*3600/(1000*+m[2])+' km/h'
 if((m=q.match(/시속 (\d+) km로 (\d+)분.*몇 m/)))return +m[1]*1000*+m[2]/60+' m'
 if((m=q.match(/속력 (\d+) m\/s로 ([\d.]+) km.*몇 초/))&&+m[1])return +m[2]*1000/+m[1]+'초'
 if((m=q.match(/인구는 (\d+)만 명이고 면적은 (\d+) km²/))&&+m[2])return +m[1]/+m[2]*10000+'명/km²'
 if((m=q.match(/(\d+)만 명에서 \d+년 (\d+)만 명.*증가율/))&&+m[1])return (+m[2]*100/+m[1]-100)+'%'
 if((m=q.match(/(\d+)%에서 \d+년 (\d+)%.*%p/)))return (+m[2]-m[1])+'%p'
 if((m=q.match(/(\d+)년 .*?(\d+)년 .*연도 차이/)))return Math.abs(m[1]-m[2])+'년'
 if((m=q.match(/운요호 사건은 (\d+)년, 강화도 조약은 (\d+)년.*먼저/))&&m[1]!==m[2])return +m[1]<+m[2]?'운요호 사건':'강화도 조약'
 if((m=q.match(/일본과 맺은 (.+?)과 \d+년 미국.*일본과 맺은 조약/)))return m[1]
 return null
}
export const signature=t=>JSON.stringify([t.id,t.skill,t.subject,t.question,t.answer,t.alternative,t.reason])
const clean=s=>String(s??'').normalize('NFKC').trim().replaceAll(/\s/g,'').replace(/(?<=\d),(?=\d{3}\b)/g,'')
const shape=s=>clean(s).replace(/[0-9]+(?:\.\d+)?/g,'#').replace(/[?.,“”]/g,'')
function choiceIssues(t,key){
 const {alternative:o,answer:a}=t
 if(!o||clean(o)===clean(a)||clean(o)===clean(key))return ['보기 중복']
 if(t.subject==='영어'){
  if(!['who','whose','which','that','whom'].includes(o))return ['오답 형식']
  if(o===key)return ['복수 정답']
 }else if(t.skill==='속력'&&quantity(o,'speed')!==null&&Math.abs(quantity(o,'speed')-quantity(key,'speed'))<1e-9)return ['복수 정답']
 else if(/^[-+]?\d/.test(key)){
  const suffix=v=>clean(v).match(/^[+-]?\d+(?:\.\d+)?(.*)$/)?.[1]
  if(suffix(o)!==suffix(key))return ['오답 단위·형식']
  if(t.subject!=='수학'&&parseFloat(o)<0)return ['오답 범위']
  if(t.skill==='교점 수'&&!['0','1','2'].includes(clean(o)))return ['오답 범위']
  if(t.skill==='근거 추출'&&parseFloat(o)>Number(t.question.match(/응답자 (\d+)/)?.[1]))return ['오답 범위']
 }
 return []
}
export function inspectBatch(rows){
 if(rows.length!==briefs.length||rows.some((r,i)=>r.id!==briefs[i].id))throw Error('문항 누락 또는 순서 오류')
 const seen=new Set(),skills=new Set()
 return rows.map((r,i)=>{
  const ref=r.id===replacement.id&&r.skill===replacement.skill?replacement:briefs[i]
  const issues=[]
  const form=shape(r.question),concept=r.subject+'|'+r.skill
  if(seen.has(form)||skills.has(concept))issues.push('유사 문항')
  seen.add(form);skills.add(concept)
  if(r.missing)return [...issues,'생성 실패']
  if(r.question!==ref.question||r.skill!==ref.skill||r.subject!==ref.subject)issues.push('발문 변경')
  const key=readAnswer(r.question)
  if(!key||key!==ref.answer||clean(r.answer)!==clean(key))issues.push('정답·단위')
  else if(r.answer!==ref.answer)issues.push('정답 표기 통일')
  issues.push(...choiceIssues(r,ref.answer))
  // Fail closed on unverified free-form explanations. A mismatch is not proof of a factual error.
  if(r.reason!==ref.reason||!proofValid(r))issues.push('해설 근거 미확인')
  if(r.alternative!==ref.alternative&&!issues.some(v=>/보기|오답|복수/.test(v)))issues.push('오답 근거 미확인')
  return issues
 })
}
export function repairBatch(input){
 let rows=structuredClone(input),issues=inspectBatch(rows)
 const rounds=[]
 for(let attempt=0;attempt<4&&issues.some(v=>v.length);attempt++){
  const next=rows.map((t,i)=>{
   const errors=issues[i]
   if(!errors.length)return t
   if(errors.includes('유사 문항')&&t.id===replacement.id)return {...replacement}
   const ref=t.id===replacement.id&&t.skill===replacement.skill?replacement:briefs[i]
   if(t.missing||errors.includes('발문 변경'))return {...ref}
   const item={...t}
   if(errors.some(e=>e.startsWith('정답')))item.answer=ref.answer
   if(errors.some(e=>/오답|보기|복수/.test(e)))item.alternative=ref.alternative
   if(errors.includes('해설 근거 미확인'))item.reason=ref.reason
   return item
  })
  if(next.every((t,i)=>signature(t)===signature(rows[i])))break
  rows=next
  issues=inspectBatch(rows)
  rounds.push({rows,issues})
 }
 return {rows,issues,rounds}
}
export function agrees(t,v){
 return !!v&&v.signature===signature(t)&&v.question===t.question&&v.options.length===2&&
 ['A','B'].includes(v.verdict)&&v.options[v.verdict==='A'?0:1]===t.answer&&v.options.includes(t.alternative)
}
