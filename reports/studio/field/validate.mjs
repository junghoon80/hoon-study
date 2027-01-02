import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../../field/'+name,import.meta.url),'utf8')
const json=name=>JSON.parse(read(name+'.json'))
const lines=name=>read(name+'.psv').trim().split('\n')
const sources=json('playback'),notes=Object.fromEntries(lines('notes').map(l=>l.split('|')))
const reviewed=json('reviewed')
const drafts=lines('drafts'),revised=lines('questions')
const blind=json('review'),grounded=json('grounded')
const signature=q=>q.normalize('NFKC').replace(/[0-9]+(\.\d+)?/g,'#').replace(/[\s?.‘’]/g,'')
function verdict(line,store){
 const [,q,a,b]=line.split('|'),opts=[a,b].sort()
 const pair=store[JSON.stringify([q,...opts]).replaceAll('","','", "')]
 if(!pair||pair.length!==2)return null
 return pair.map((response,i)=>{
  const matches=Array.from(response.matchAll(/VERDICT=(BOTH|NONE|A|B)/g))
  if(matches.length!==1)return '형식 오류'
  const v=matches[0][1]
  return ['A','B'].includes(v)?(opts[('AB'.indexOf(v)+i)%2]===a?'일치':'반대'):v==='BOTH'?'복수':'없음'
 })
}
export function scan(adjudications={},input=revised){
 const seen=new Set()
 return input.map((line,i)=>{
  const [key,q,a,b,why]=line.split('|'),id=i+1,lecture=key.slice(0,2),source=sources[lecture]
  const errors=[],first=verdict(drafts[i],blind),second=verdict(line,grounded)
  const note=notes[key],start=source?.frames[key]?.[0]
  if(!note||!start||!source.title||!drafts[i].startsWith(key+'|'))errors.push('근거 누락')
  if(line.split('|').length!==5||!q||!a||!b||!why||a.trim()===b.trim()||why.length<10)errors.push('보기·해설')
  if(seen.has(signature(q)))errors.push('유사 발문')
  seen.add(signature(q))
  if(!first||!second)errors.push('검토 누락')
  const disputed=second?.some(v=>v!=='일치')
  const decision=adjudications[id]
  const binding=JSON.stringify([line,source?.url,start,note,second])
  if(disputed&&(!decision?.reason||decision.binding!==binding))errors.push('독립 검토 불일치')
  if(line!==revised[i]||JSON.stringify(reviewed[i])!==JSON.stringify([binding,source?.title,first]))errors.push('변경 후 재검토')
  return {id,key,lecture,q,a,b,why,note,start,first,second,changed:drafts[i]!==line,disputed,decision:disputed?decision?.reason:null,errors,binding}
 })
}
export function pack(rows,subject,n){
 if(!Number.isInteger(subject)||subject<0||subject>5||![15,30].includes(n))return []
 const buckets=[0,1,2].map(i=>rows.filter(t=>!t.errors.length&&t.lecture===String(subject)+i))
 if(buckets.some(b=>b.length<n/3))return []
 const set=Array.from({length:n},(_,i)=>buckets[i%3][Math.floor(i/3)])
 return new Set(set.map(r=>r.id)).size===n?set:[]
}
export {sources}
