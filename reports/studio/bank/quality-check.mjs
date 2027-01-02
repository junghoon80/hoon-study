import assert from 'node:assert/strict'
import {briefs,replacement} from './quality-tasks.mjs'
import {inspectBatch,repairBatch,readAnswer,signature} from './quality.mjs'
const final=briefs.map(t=>t.id===replacement.id?replacement:t)
const independent=['54명','단정할 수 없다','첫 번째 문장','who','which','whose','2','6','7','21.6 km/h','1800 m','200초','3000명/km²','20%','7%p','6년','운요호 사건','강화도 조약']
assert.deepEqual(final.map(t=>readAnswer(t.question)),independent)
assert.equal(inspectBatch(final).flat().length,0)
assert.ok(inspectBatch(briefs)[1].includes('유사 문항'))
for(const [i,t] of final.entries()){
 for(const patch of [{answer:t.alternative},{question:t.question+' 조건 변경'},{reason:t.reason+' 따라서 답은 달라요.'},{alternative:'잘못된 보기'},{alternative:t.answer}]){
  const broken=structuredClone(final)
  Object.assign(broken[i],patch)
  assert.notEqual(signature(t),signature(broken[i]))
  assert.ok(inspectBatch(broken)[i].length,t.id)
  const repaired=repairBatch(broken)
  assert.deepEqual(repaired.rows,final)
  assert.equal(repaired.issues.flat().length,0)
 }
}
for(const [i,patch] of [[9,{answer:'6 m/s'}],[9,{alternative:'6 m/s'}],[12,{answer:'3000'}],[14,{answer:'7%'}],[6,{question:final[6].question.replace('21','26')}],[3,{alternative:'who'}]]){
 const broken=structuredClone(final)
 Object.assign(broken[i],patch)
 assert.ok(inspectBatch(broken)[i].length)
}
assert.equal(readAnswer(final[6].question.replace('21','26')),'0')
assert.throws(()=>inspectBatch(final.slice(1)))
console.log('18 independent keys, 90 mutations, duplicate replacement and 6 boundary tests OK')
import {agrees} from './quality.mjs'
for(const t of final){
 const v={question:t.question,signature:signature(t),options:[t.answer,t.alternative],verdict:'A'}
 assert.ok(agrees(t,v))
 for(const change of [{verdict:'both'},{verdict:'error'},{verdict:'B'},{signature:''},{question:t.question+'!'}])assert.ok(!agrees(t,{...v,...change}))
 assert.ok(!agrees({...t,reason:'오류'},v))
}
console.log('108 stale or inconsistent review checks OK')
import {proofValid} from './quality-evidence.mjs'
for(const t of final){
 assert.ok(proofValid(t))
 if(t.subject==='수학'||t.subject==='과학'||t.subject==='통합사회'){
  const broken={...t,reason:t.reason.replace(/\d+(?:\.\d+)?/,'999')}
  assert.ok(!proofValid(broken))
 }
}
console.log('proof formats and invalid intermediate values OK')
