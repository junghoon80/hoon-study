import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.HOON_CHROMIUM||'/usr/bin/chromium'})
try{
 const p=await b.newPage()
 await p.setContent(await readFile(new URL('../hoon-studio.html',import.meta.url),'utf8'))
 await p.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')})
 for(const [d,width,height] of [[3,390,844],[0,844,390],[1,1180,820],[2,1440,900]]){
  await p.setViewportSize({width,height})
  const issues=await p.evaluate(async d=>{
   const issues=[]
   for(const id of ids){
    device=d;jump(id)
    const result=await axe.run('.desk',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
    for(const v of result.violations)issues.push([id,v.id,v.nodes[0].html.slice(0,100)])
   }
   return issues
  },d)
  console.log(width,issues)
  assert.deepEqual(issues,[])
 }
}finally{await b.close()}
