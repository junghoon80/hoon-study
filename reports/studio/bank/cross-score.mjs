// Fixed labels for the archived experiment. Re-label any new batch before scoring.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {judge,gate} from './cross.mjs'
const batch=JSON.parse(readFileSync(process.argv[2]))
const gold=['B','A','B','A','none','B','none','A','none','none','none','none','none','none','none','none','none','A']
assert.equal(batch.rows.length,33)
assert.equal(batch.missing.length,0)
assert.equal(batch.lessons.length,6)
for(const [i,r] of batch.rows.entries()){
 const truth=r.gold??gold[i]
 assert.equal(judge(r,r.options),r.rule)
 assert.equal(r.rule,truth,r.id)
 assert.equal(gate(r.key,r.review,r.rule),r.pass)
 r.truth=truth;r.bad=truth!==r.key
}
for(const group of ['generated','control']){
 const rows=batch.rows.filter(r=>r.group===group),count=f=>rows.filter(f).length
 console.log(group,{bad:count(r=>r.bad),heldBad:count(r=>r.bad&&!r.pass),heldGood:count(r=>!r.bad&&!r.pass),good:count(r=>!r.bad),reviewCorrect:count(r=>r.truth===r.review),reviewMiss:count(r=>r.bad&&r.review===r.key),format:count(r=>r.review==='error')})
}
