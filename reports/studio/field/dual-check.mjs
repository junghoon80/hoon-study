import {audit,publish,failures,signatures,correct} from './gate.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {rows,sets,approved}=publish()
const html=readFileSync(new URL('../../hoon-field.html',import.meta.url),'utf8')
const payload=JSON.parse(html.split('const data=')[1].split('\n')[0])
assert.deepEqual(payload.rows.map(t=>t.id),approved.map(t=>t.id))
for(const r of rows.filter(t=>t.errors.length)){
 assert(!html.includes(r.q),r.q)
 assert(!sets.some(s=>Object.values(s).flat().includes(r.id)))
}
for(const change of [r=>r.review=null,r=>r.review.models.pop(),r=>r.t.why='변경',r=>r.ref.url='',r=>r.t.b='변경',r=>r.ref.rule='변경']){
 const r=structuredClone(audit.find(r=>r.t.id===11))
 change(r)
 assert(failures(r,signatures).length)
}
for(const r of audit){
 assert.equal(r.ref.expected,r.t.a)
 if(r.fix){
 assert.equal(correct(r.t,'0 kg').value,r.t.a)
 assert(!correct(r.t,r.fix.value).repaired)
 }
}
for(const [i,s] of sets.entries())for(const [n,ids] of Object.entries(s)){
 assert.equal(new Set(ids).size,ids.length)
 assert(ids.every(id=>approved.some(t=>t.id===id&&+t.lecture[0]===i)))
 if(n!=='6'&&ids.length)assert.equal(ids.length,+n)
}
console.log(rows.length,approved.length,'blocked',rows.filter(t=>t.errors.length).map(t=>t.id),'repairs',audit.filter(r=>r.fix?.repaired).length)
