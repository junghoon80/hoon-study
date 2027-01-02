import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {catalog,subjects} from './catalog.mjs'
import {bankEngine} from './engine.mjs'
import {change,repairView,seedRepair} from './repair.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(read('../../'+f+'.json'))
const rows=catalog(json('bank/drafts'))
const lab={quality:{...json('quality/result'),repeat:json('quality/repeat'),audit:json('quality/audit')},cross:json('cross/results'),assessment:json('recovery/assessment'),writer:json('recovery/writer'),review:json('recovery/codex-review')}
const shell='<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>H:Study · 채점 기록</title><style>'+read('bank.css')+'</style><div id="app"></div><script>'+read('client.js')+'</script>'
export function service(file,seed=false){
 const tokens=Object.fromEntries(['student','parent','review'].map(role=>[role,randomUUID()]))
 let bank=bankEngine(rows,existsSync(file)?JSON.parse(readFileSync(file)):{} )
 if(seed)seedRepair(bank)
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  function send(status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))}
  if(req.url==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(shell)}
  const role=Object.keys(tokens).find(k=>req.headers.authorization==='Bearer '+tokens[k])
  if(!role||req.url!=='/api'||req.method!=='POST')return send(403,{error:'접근 권한이 없어요.'})
  try{
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>8192)return send(413,{error:'입력이 너무 길어요.'})}
   const {s,tab,focus,revision,action}=JSON.parse(raw)
   if(!Number.isInteger(s)||!subjects[s])throw Error()
   let error=''
   if(action){
    if(revision!==(bank.data.revision||0))error='기록이 변경되어 새로 불러왔어요.'
    else{
     const copy=bankEngine(rows,structuredClone(bank.data))
     if(!change(copy,role,s,action,lab))error='권한, 처리 상태와 필수 사유를 확인해 주세요.'
     else{
      copy.data.revision=revision+1
      writeFileSync(file+'.tmp',JSON.stringify(copy.data),{mode:0o600})
      renameSync(file+'.tmp',file)
      bank=copy
     }
    }
   }
   send(error?409:200,{revision:bank.data.revision||0,html:repairView(bank,role,s,tab,lab,false,focus),error})
  }catch{send(400,{error:'처리하지 못했어요. 새로고침해 주세요.'})}
 })
 return {server,tokens}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const demo=process.argv.includes('--demo')
 const {server,tokens}=service(process.env.BANK_STORE||homedir()+'/.hstudy-bank'+(demo?'-demo':'')+'.json',demo)
 server.listen(Number(process.env.PORT||8746),'127.0.0.1',()=>console.log(process.env.BANK_TEST?JSON.stringify(tokens):Object.entries(tokens).map(([role,token])=>role+' http://127.0.0.1:'+server.address().port+'/#'+token).join('\n')))
}
