let subject=2,tab='',picked=0,revision,waiting=Promise.resolve(),busy=false
const bearer=location.hash.slice(1)
async function reload(action){
 if(busy)return
 busy=true
 try{
  const response=await fetch('/api',{method:'POST',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify({s:subject,tab,focus:picked,revision,action})})
  const result=await response.json()
  if(result.html){document.querySelector('#app').innerHTML=result.html;revision=result.revision}
  if(!response.ok)throw Error(result.error)
 }catch(e){(document.querySelector('#warning')||document.querySelector('#app')).textContent=e.message}
 finally{busy=false}
}
function actOnButton(b){
 const action=b.dataset.r,no=Number(b.dataset.no),n=Number(b.dataset.value)
 if(action==='subject'){subject=no;picked=0}
 else if(action==='pick')picked=no
 else if(['quality','cross','ai','review','student','parent'].includes(action)){tab=action;picked=0}
 else if(action!=='reload'){
  if(action==='answer'||action==='start')picked=0
  return {action,no,n,note:document.querySelector('#reason')?.value,override:document.querySelector('#override')?.checked,confirmed:document.querySelector('#confirmed')?.checked}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-r]')
 if(b&&!busy)waiting=reload(actOnButton(b))
})
waiting=reload()
