// Optional local-only, single-learner demo for separate browser sessions.
// Each random URL has one in-memory snapshot. There is no account service.
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

function bridge(){
 const endpoint=new URL('record',location.href)
 let version=0,saved='',timer,stopped=false
 const shared=()=>JSON.stringify({...state,seconds:[...state.seconds],eventTitle:'',target:null,when:null,edit:null,removed:null,weekOffset:0,pickedDay:null,notesOpen:false,erase:false})
 const indicator=document.createElement('span')
 indicator.setAttribute('role','status')
 indicator.style.cssText='display:block;text-align:center;padding:5px;background:#eaf0ff;color:#214785;font-size:13px'
 document.body.prepend(indicator)
 const status=text=>indicator.textContent='로컬 체험 · '+text
 const refresh=async()=>{
  const res=await fetch(endpoint)
  if(!res.ok)throw Error()
  const data=await res.json()
  if(data.value){
   state={...initial(),...data.value,seconds:new Set(data.value.seconds)}
   if(state.job===1)queue()
  }
  version=data.version;saved=shared()
  status('이 주소를 연 브라우저끼리 예시 기록을 공유해요. 실제 정보는 입력하지 마세요.')
 }
 async function save(){
  if(stopped||!saved)return
  const value=shared()
  if(value===saved)return
  stopped=true
  try{
   const result=await fetch(endpoint,{method:'PUT',body:value,headers:{'Content-Type':'application/json','If-Match':String(version)}})
   if(result.status===409){
    status('다른 창에 새 기록이 있어요. 이 창의 저장을 멈췄어요. 필요한 내용을 보관한 뒤 새로고침해 주세요.')
    return
   }
   if(!result.ok)throw Error()
   saved=value;version++;status('저장 완료 · 다른 기기에서는 같은 주소를 새로 열어 주세요.')
  }catch{status('저장 실패 · 연결을 확인해 주세요.')}
  stopped=false
 }
 document.body.inert=true
 refresh().then(()=>{
  document.body.inert=false;render()
  for(const event of ['input','click','pointerup','pause','ended','timeupdate','visibilitychange']){
   document.addEventListener(event,()=>{clearTimeout(timer);timer=setTimeout(save,100)},true)
  }
  setInterval(save,1500)
 }).catch(()=>{status('기록을 불러오지 못했어요. 로컬 서버를 확인해 주세요.')})
}
export async function preview(){
 const path='/'+randomUUID()+'/'
 const html=(await readFile(new URL('../hoon-studio.html',import.meta.url),'utf8'))
  .replace('학습 데이터는 현재 탭에서만 유지돼요.','예시 학습 기록은 로컬 서버 종료 시 삭제돼요.')
  .replace('</body>','<script>('+bridge.toString()+')()</script></body>')
 let version=0,value=null,origin
 const server=createServer(async(req,res)=>{
  const end=(code,body='')=>{res.writeHead(code);res.end(body)}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  if('http://'+req.headers.host!==origin)return end(403)
  if(req.url===path&&req.method==='GET'){res.setHeader('Content-Type','text/html; charset=utf-8');return end(200,html)}
  if(req.url!==path+'record')return end(404)
  if(req.method==='GET'){res.setHeader('Content-Type','application/json');return end(200,JSON.stringify({version,value}))}
  if(req.method!=='PUT'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return end(403)
  try{
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>4000000)return end(413)}
   if(req.headers['if-match']!==String(version))return end(409)
   value=JSON.parse(body);version++;end(204)
  }catch{end(400)}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 origin='http://127.0.0.1:'+server.address().port
 return {url:origin+path,close:()=>server.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {url}=await preview()
 console.log('같은 컴퓨터의 브라우저에서만 사용하는 가상 계정 체험 주소예요.',url)
}
