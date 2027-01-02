// This scorecard belongs only to the archived set. New free-form rationales require a new audit.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {agrees,inspectBatch,repairBatch,signature} from './quality.mjs'
const read=f=>JSON.parse(readFileSync(new URL('../../quality/'+f,import.meta.url)))
const {results,lessons}=read('result.json'),audit=read('audit.json')
const repeat=read('repeat.json')
const ids=new Set(results.map(r=>r.final.id))
assert.equal(ids.size,18)
assert.equal(lessons.length,6)
assert.equal(Object.keys(audit).length,18)
const repaired=repairBatch(results.map(r=>r.guided))
assert.equal(repaired.issues.flat().length,0)
const final=results.map(r=>r.final)
assert.deepEqual(repaired.rows,final)
for(const [i,row] of results.entries()){
 const record=audit[row.final.id]
 assert.ok(record)
 assert.equal(row.final.answer,record.answer)
 assert.equal(row.final.alternative,record.other)
 assert.equal(row.final.reason,record.explanation)
 assert.equal(row.final.question,record.question)
 assert.ok(agrees(row.final,row.review),row.final.id)
 assert.deepEqual(row.errors,[])
 assert.ok(agrees(row.final,repeat.reviews[i]))
 assert.deepEqual(repeat.reviews[i].options,[...row.review.options].reverse())
 assert.deepEqual(repeat.issues[i],[])
 for(const stage of ['before','guided']){
  assert.equal(signature(row[stage]),record[stage].snapshot)
  assert.equal(record[stage].issues.includes('생성 실패'),!!row[stage].missing)
 }
}
for(const stage of ['before','guided','final']){
 const tags=stage==='final'?inspectBatch(final).map((issues,i)=>{
  const r=results[i],ref=audit[r.final.id]
  if(r.final.answer!==ref.answer)issues.push('정답')
  if(r.final.alternative!==ref.other)issues.push('오답')
  if(r.final.reason!==ref.explanation)issues.push('해설')
  if(!agrees(r.final,r.review))issues.push('독립 검토')
  return issues
 }):results.map(r=>audit[r.final.id][stage].issues)
 const count=tag=>tags.filter(t=>t.includes(tag)).length
 const total=tags.filter(t=>t.length).length
 console.log(stage,{total,rate:(100*total/results.length).toFixed(1)+'%',missing:count('생성 실패'),answer:count('정답'),reason:count('해설'),alternative:count('오답'),duplicate:count('중복'),keyOrMissing:tags.filter(t=>t.includes('생성 실패')||t.includes('정답')).length})
}
assert.deepEqual(inspectBatch(final),final.map(()=>[]))
