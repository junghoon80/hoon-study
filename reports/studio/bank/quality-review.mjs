import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {signature} from './quality.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
export function blindReview(rows,reverse=false){
 const prompts=rows.map(({question,answer,alternative},i)=>({question,options:((i*7%13)<6)!==reverse?[alternative,answer]:[answer,alternative]}))
 const input=JSON.stringify(prompts)
 const {model,answers}=JSON.parse(execFileSync(root+'.env-cross/bin/python',[root+'tests/ebsi-ipad/cross-review.py'],{input,encoding:'utf8'}))
 if(rows.length!==answers.length)throw Error('검토 누락')
 return answers.map((a,i)=>({...a,model,...prompts[i],signature:signature(rows[i])}))
}
