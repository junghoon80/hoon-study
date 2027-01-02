import {additions,input} from './extensions.mjs'
import {scan} from './validate.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
const dir=new URL('../../dual/',import.meta.url)
const group=process.argv[2]||'blind'
const selected=scan().filter(r=>r.disputed)
if(selected.length!==30)throw Error('재심 대상 변경')
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',dir)))
const data=group==='blind'?{}:load('references')
const items=selected.map((r,i)=>{
 const order=(i*7%17)<8
 return {id:String(r.id),material:group==='blind'?'교과 지식으로 직접 판단하세요.':data[r.id].rule,question:r.q,choices:order?[r.b,r.a]:[r.a,r.b]}
})
if(group!=='blind')items.push(...additions.map(input))
writeFileSync(new URL(group+'.json',dir),JSON.stringify(items,null,1))
