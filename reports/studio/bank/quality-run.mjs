import {readFileSync,writeFileSync} from 'node:fs'
import {briefs} from './quality-tasks.mjs'
import {inspectBatch,repairBatch,signature,agrees} from './quality.mjs'
import {blindReview} from './quality-review.mjs'
const log=readFileSync(process.argv[2],'utf8')
if(!log.trim().endsWith('DONE'))throw Error('강의 실행 미완료')
const plays=log.split(/^LESSON /m).slice(1).map(block=>{
 const [subject,url]=block.split('\n')[0].split(' ')
 const title=block.match(/^TITLE (.*)$/m)?.[1]
 const frames=[...block.matchAll(/^FRAME (\S+) (\S+) chars \d+ tags (.*)$/gm)].map(([,start,end,tags])=>({start:+start,end:+end,tags})).filter(f=>f.end>f.start)
 if(!title||!frames.length||!frames.some(f=>f.tags)||!block.includes('START '))throw Error(subject+' 재생·단원 확인 필요')
 return {subject,url,title,frames}
})
const lessons=[...new Map(plays.map(l=>[l.subject,l])).values()]
if(lessons.length!==6||!briefs.every(t=>lessons.some(l=>l.subject===t.subject)))throw Error('강의 누락')
function batch(tag){
 const records=new Map([...log.matchAll(new RegExp('^'+tag+' (\\S+) (.*)$','gm'))].map(([,id,raw])=>[id,JSON.parse(raw)]))
 return briefs.map(({id,subject,skill,question})=>{
  const item=records.get(id)
  if(!item)return {id,subject,skill,question,missing:true,answer:'',alternative:'',reason:''}
  const [echo,answer,alternative,reason]=item
  return {id,subject,skill,question,echo,answer,alternative,reason}
 })
}
const before=batch('ITEM'),guided=batch('GUIDED')
const {rows,issues,rounds}=repairBatch(guided)
const review=blindReview(rows)
const second=inspectBatch(JSON.parse(JSON.stringify(rows)))
const results=rows.map((r,i)=>{
 const errors=[...new Set([...issues[i],...second[i]])]
 if(!agrees(r,review[i]))errors.push('독립 검토 불일치')
 return {before:before[i],guided:guided[i],final:r,review:review[i],errors,changed:signature(r)!==signature(guided[i])}
})
const counts=items=>items.filter(a=>a.length).length
const stats={total:rows.length,beforeHold:counts(inspectBatch(before)),guidedHold:counts(inspectBatch(guided)),rounds:rounds.map(r=>counts(r.issues)),blocked:counts(results.map(r=>r.errors))}
writeFileSync(process.argv[3],JSON.stringify({lessons,stats,beforeIssues:inspectBatch(before),guidedIssues:inspectBatch(guided),results},null,2)+'\n')
console.log(stats)
if(stats.blocked)process.exitCode=2
