import {readFileSync,writeFileSync} from 'node:fs'
import {sources} from './validate.mjs'
import {publish,audit} from './gate.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const {approved,rows,sets}=publish()
function build(name,data){
 const payload=JSON.stringify(data).replaceAll('<','\\u003c')
 writeFileSync(new URL('../../hoon-'+name+'.html',import.meta.url),`<!doctype html><html lang="ko"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>H:Study · ${name==='field'?'강의 문제집':'검토실'}</title><style>${read('../bank/bank.css')}${read('field.css')}</style><div id="root"></div><script>const data=${payload}
${read('shared.js')}
${read(name+'.js')}</script></html>`)
}
build('field',{rows:approved.map(({id,q,a,b,why,lecture,start,note,type,x,y,alt})=>({id,q,a,b,why,lecture,start,note,type,x,y,alt})),sources:Object.fromEntries(Object.entries(sources).map(([k,{title,url}])=>[k,{title,url}])),sets})
build('dual',audit.map(r=>({...r,errors:rows.find(t=>t.id===r.t.id).errors})))
