const {rows,sets,sources}=data,byID=new Map(rows.map(t=>[t.id,t]))
let s=0,n=0,at=0,answers={},drafts={}
const key=()=> 'hs-field-2-'+s+'-'+n
for(let i=0;i<6;i++)for(const count of [15,30])try{localStorage.removeItem('hs-field-1-'+i+'-'+count)}catch{}
const list=()=>n?sets[s][n].map(id=>byID.get(id)):[]
const version=()=>sets[s][n].join(',')
function persist(){try{localStorage.setItem(key(),JSON.stringify({answers,drafts,at,version:version()}))}catch{}}
function start(k){
 if(!sets[s][k]?.length||k!==6&&sets[s][k].length!==k)return
 n=k
 let saved
 try{saved=JSON.parse(localStorage.getItem(key()))}catch{}
 if(saved?.version!==version())saved={}
 at=list()[saved.at]?saved.at:0;answers=saved.answers||{};drafts=saved.drafts||{}
}
function home(){
 const group=rows.filter(t=>+t.lecture[0]===s&&!t.type)
 return '<h1>'+labels[s]+' 강의 문제집</h1><div class="stats">'+[0,1,2].map(i=>{
  const code=String(s)+i
  return box('<small>강의 0'+(i+1)+'</small><h2>'+esc(sources[code].title.split(' - ').at(-1))+'</h2><b>'+group.filter(t=>t.lecture===code).length+'문항</b><a href="'+sources[code].url+'" target="_blank" rel="noopener">EBSi 강의 보기 ↗</a>')
 }).join('')+'</div>'+box('<h2>세 강의에서 골고루 연습해요</h2><p>강의마다 5개 또는 10개씩 담아요. '+(!sets[s][30].length?'30문항은 검토가 끝나면 열려요.':'')+'</p><div class="row">'+[15,30].map(k=>btn('start',k+'문항 풀기',k,k===15?'primary':'',sets[s][k].length!==k)).join('')+(sets[s][6].length?btn('start','서술형·그래프·그림 '+sets[s][6].length+'문항',6):'')+'</div>')
}
function study(){
 const all=list(),t=all[at],picked=answers[t.id],seen=picked!==undefined,write=t.type==='서술형'
 root.answerOrder=t.id%3?[t.b,t.a]:[t.a,t.b]
 const form=write?'<textarea aria-label="풀이" placeholder="계산식과 이유를 적어요." '+(seen?'readonly':'')+'>'+esc(drafts[t.id]||'')+'</textarea>'+(!seen?btn('submit','예시 풀이와 비교',0,'primary',!drafts[t.id]?.trim()):''):'<div class="choices">'+root.answerOrder.map((o,i)=>btn('answer',(i?'②　':'①　')+o,i,seen&&o===t.a?'done':picked===o?'active':'',seen)).join('')+'</div>'
 const info=seen?'<p class="material"><b>'+(write?'스스로 확인해요 · 방향, 절댓값, 단위를 비교해요':picked===t.a?'정답이에요':'다시 확인해요 · '+esc(t.a))+'</b><br>'+esc(t.why)+'</p><small>'+esc(t.note)+' · '+Math.floor(t.start/60)+'분 '+Math.floor(t.start%60)+'초 부근</small>':''
 return '<div class="heading"><h1>'+labels[s]+'　'+(t.type||'문제 풀이')+'　'+(at+1)+' / '+all.length+'</h1>'+btn('list','문제집으로')+'</div><div class="paper">'+box('<small>강의 '+(Number(t.lecture[1])+1)+'　·　문항 #'+t.id+'</small><h2>'+esc(t.q)+'</h2>'+figure(t)+form+info+'<div class="line">'+btn('at','이전',at-1,'',at===0)+btn('at','다음',at+1,'primary',at===all.length-1)+'</div>')+box('<h2>제출 '+all.filter(t=>answers[t.id]!==undefined).length+' · 객관식 정답 '+all.filter(t=>answers[t.id]===t.a).length+'</h2><div class="fills">'+all.map((t,i)=>btn('at',i+1,i,i===at?'active':answers[t.id]!==undefined?'done':'')).join('')+'</div>')+'</div>'
}
function render(){
 root.innerHTML='<header><strong><i>h</i> H:Study <span>강의 문제은행</span></strong>'+btn('list','문제집')+'</header><main><div class="subjects">'+labels.map((l,i)=>btn('subject',l,i,s===i?'current':'')).join('')+'</div>'+(n?study():home())+'<footer>연습용 목업 · 서술형은 예시 풀이로 직접 확인해요.</footer></main>'
}
root.oninput=e=>{if(e.target.matches('textarea')){drafts[list()[at].id]=e.target.value;root.querySelector('[data-k=submit]').disabled=!e.target.value.trim();persist()}}
root.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 const k=b.dataset.k,i=+b.dataset.i
 if(k==='subject'||k==='list'){if(k==='subject')s=i;n=0;at=0}
 else if(k==='start')start(i)
 else if(k==='at'&&list()[i])at=i
 else if(k==='answer'&&n)answers[list()[at].id]=root.answerOrder[i]
 else if(k==='submit'&&n)answers[list()[at].id]=null
 if(n)persist()
 render()
}
render()
