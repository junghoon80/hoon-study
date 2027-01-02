import assert from 'node:assert/strict'
import {tasks} from './tasks.mjs'
import {judge,quantity,solution,gate} from './cross.mjs'
const check=(i,choices,expected)=>assert.equal(judge(tasks[i],choices),expected)
check(9,['18 km/h','5 m/s'],'both')
check(10,['10 m/s','36 km/h'],'both')
check(11,['10 m/s','36 m/s'],'A')
check(9,['5 km/h','18 m/s'],'none')
check(12,['3,000명/km²','30명/km²'],'A')
check(13,['25%p','25%'],'B')
check(14,['25%','5%p'],'B')
check(3,['who','that'],'A')
check(4,['which','that'],'A')
check(5,['who','whose'],'B')
for(const v of ['1,00','NaN','5 m','5 m/s²','1.0.2 km/h'])assert.equal(quantity(v,'speed'),null)
assert.throws(()=>solution({type:'growth',data:{before:0,after:12}}))
assert.throws(()=>solution({type:'density',data:{population:2,scale:1,area:0}}))
for(const [kind,pair] of [['restrictPerson',['who','that']],['restrictThing',['which','that']],['objectPerson',['who','whom']]])
 assert.equal(judge({type:'pronoun',data:{kind}},pair),'both')
assert.equal(gate('A','A','A'),true)
for(const v of ['none','both','B',null,'error'])assert.equal(gate('A',v,'A'),false)
console.log('conversion, statistics, multiple answers and fail-closed checks passed')
import {readFileSync} from 'node:fs'
import {bankEngine} from './engine.mjs'
import {catalog} from './catalog.mjs'
import {crossAudit,change,matches} from './repair.mjs'
const json=name=>JSON.parse(readFileSync(new URL('../../'+name+'.json',import.meta.url)))
const lab={assessment:json('recovery/assessment'),cross:json('cross/results')}
const b=bankEngine(catalog(json('bank/drafts')))
const row=b.lookup.get('KO-AI')
assert.ok(crossAudit(row,lab))
for(const mismatch of [{verdict:'both'},{verdict:'error'},{material:'다른 자료'},{b:'변경된 보기'}]){
 const altered=structuredClone(lab)
 Object.assign(altered.cross.bankReview.find(t=>t.id==='KO-AI-0'),mismatch)
 assert.ok(!crossAudit(row,altered))
 assert.equal(change(b,'review',0,{action:'approve',confirmed:true,note:'확인',no:1},altered),false)
}
assert.deepEqual(matches(3,'5 m/s',['18 km/h','500 cm/s']),[0,1])
assert.deepEqual(matches(4,'5%p',['5%','5퍼센트포인트']),[1])
assert.deepEqual(matches(4,'3,000명/km²',['3,00,0명/km²','3000명/km²']),[1])
console.log('independent review source binding and legacy comparison OK')
