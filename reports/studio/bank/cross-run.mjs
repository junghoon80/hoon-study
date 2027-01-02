import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tasks} from './tasks.mjs'
import {gate,judge,solution} from './cross.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const log=readFileSync(process.argv[2],'utf8')
if(!log.endsWith('DONE'))throw Error('강의 검사 미완료')
const lessons=[],rows=[]
for(const block of log.split(/^LESSON /m).slice(1)){
 const [subject,url]=block.split('\n')[0].split(' ')
 const title=block.match(/^TITLE (.*)$/m)?.[1]
 const frames=[...block.matchAll(/^FRAME (\S+) (\S+) chars \d+ tags (.*)$/gm)].map(([,a,b,tags])=>({start:+a,end:+b,tags})).filter(f=>f.end>f.start)
 if(!title||!frames.length)continue
 lessons.push({subject,url,title,frames})
 for(const [,id,raw] of block.matchAll(/^ITEM (\S+) (.*)$/gm)){
  const task=tasks.find(t=>t.id===id&&t.subject===subject)
  if(!task||rows.some(r=>r.id===id))throw Error(id)
  const [echo,answer,other,reason]=JSON.parse(raw)
  rows.push({...task,options:[answer,other],reason,echo,group:'generated'})
 }
}
// Gold labels are reserved for evaluation and never sent to either model.
const controls=[
 [9,'18 km/h','12 km/h','A'],[9,'18 km/h','5 m/s','both'],[10,'6 m/s','36 m/s','none'],[11,'36 m/s','10 m/s','B'],
 [12,'3,000명/km²','300명/km²','A'],[12,'3000명/km²','3,000명/km²','both'],[13,'20%','25%','B'],[14,'5%','25%','none'],[14,'5%p','25%','A'],
 [3,'who','that','A'],[4,'that','whom','none'],[5,'who','whose','B'],
 [3,'who','that','both','restrictPerson','The girl ___ lives here is my sister.'],
 [4,'which','that','both','restrictThing','The book ___ is on the shelf is new.'],
 [3,'who','whom','both','objectPerson','The artist ___ I met is famous.']
]
for(const [i,a,b,gold,kind,sentence] of controls){
 const task={...tasks[i]}
 if(kind){task.question='표준 영어에서 빈칸에 맞는 관계대명사는? '+sentence;task.data={kind}}
 rows.push({...task,id:'test'+rows.length,group:'control',options:[a,b],gold})
}
const flip=v=>({A:'B',B:'A'})[v]||v
for(const [i,row] of rows.entries()){
 const reverse=(i*7%11)<5
 row.key=reverse?'B':'A'
 if(reverse){row.options.reverse();if(row.gold)row.gold=flip(row.gold)}
}
const refs=JSON.parse(readFileSync(root+'reports/recovery/assessment.json')).filter(t=>t.id.endsWith('-0'))
const base=refs.map(t=>({question:t.material+' '+t.question,options:[t.a,t.b]}))
const input=JSON.stringify(rows.map(({question,options})=>({question,options})).concat(base))
const {model,answers}=JSON.parse(execFileSync(root+'.env-cross/bin/python',[root+'tests/ebsi-ipad/cross-review.py'],{input,encoding:'utf8'}))
if(answers.length!==rows.length+base.length)throw Error('검토 응답 누락')
for(const [i,r] of rows.entries()){
 r.review=answers[i].verdict
 r.output=answers[i].raw
 r.rule=judge(r,r.options)
 r.expected=solution(r)
 r.pass=gate(r.key,r.review,r.rule)
}
const missing=tasks.filter(t=>!rows.some(r=>r.id===t.id)).map(t=>t.id)
const bankReview=refs.map(({id,question,material,a,b},i)=>({id,question,material,a,b,...answers[rows.length+i]}))
writeFileSync(process.argv[3],JSON.stringify({model,lessons,missing,rows,bankReview},null,2)+'\n')
console.log({lessons:lessons.length,items:rows.length,missing})
