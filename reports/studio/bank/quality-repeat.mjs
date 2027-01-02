import {readFileSync,writeFileSync} from 'node:fs'
import {blindReview} from './quality-review.mjs'
import {agrees,inspectBatch} from './quality.mjs'
const original=JSON.parse(readFileSync(process.argv[2]))
const final=original.results.map(r=>r.final)
const reviews=blindReview(final,true)
const issues=inspectBatch(final)
for(const [i,r] of original.results.entries()){
 const v=reviews[i]
 if(!agrees(r.final,r.review)||!agrees(r.final,v))issues[i].push('독립 검토 불일치')
 if(r.review.options[0]!==v.options[1]||r.review.options[1]!==v.options[0])throw Error('보기 전환 실패')
}
writeFileSync(process.argv[3],JSON.stringify({reviews,issues},null,2)+'\n')
const errors=issues.flatMap((v,i)=>v.length?[final[i].id]:[])
console.log('reversed',errors)
if(errors.length)process.exitCode=2
