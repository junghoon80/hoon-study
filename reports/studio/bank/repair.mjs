import {inspectBatch,repairBatch,signature,agrees} from './quality.mjs'
import {correctIndex,checkItem} from './engine.mjs'
import {skills,subjects} from './catalog.mjs'
import {quantity} from './cross.mjs'
import {solve} from './verify.mjs'
export const decisions={open:'검토 중',rekey:'정답 정정',both:'복수 정답 인정',void:'문항 무효',reject:'기존 채점 유지'}
const sameVersion=(a,c)=>a.id===c.id&&a.v===c.v
const ticket=(b,a)=>b.data.cases.find(c=>sameVersion(a,c))
export function seedRepair(b){
 if(b.data.seeded)return
 for(let s=0;s<6;s++){
  const [first,bad,last]=b.pool(s)
  for(const r of [first,last])b.record(r.id,correctIndex(r.id))
  const key=correctIndex(bad.id)
  b.record(bad.id,1-key,'peer',1-key)
  b.record(bad.id,key,'me',1-key)
  b.data.mistakes[bad.id]=true
 }
 b.data.seeded=true
}
export function result(b,a){
 const state=ticket(b,a)?.state
 if(state==='void')return null
 return state==='both'||a.choice===(state==='rekey'?ticket(b,a).key:a.key)
}
function attempts(b,s,user){return b.data.attempts.filter(a=>a.user===user&&a.s===s)}
function score(b,s,user){
 const marks=attempts(b,s,user).map(a=>result(b,a)).filter(x=>x!==null)
 return marks.filter(Boolean).length+' / '+marks.length
}
function refreshError(b,id){
 const last=b.data.attempts.findLast(a=>a.id===id&&a.user==='me'&&result(b,a)!==null)
 if(last&&result(b,last)===false)b.data.mistakes[id]=true
 else delete b.data.mistakes[id]
}
// Only the six reviewed template forms have equivalence rules. Unrecognized alternatives
// also fail the exact option whitelist in checkItem.
export function equivalent(s,v){
 if(s===3||s===4){
  for(const type of s===3?['speed','distance','duration']:['density','growth','points']){
   const value=quantity(v,type)
   if(value!==null)return type+' '+value.toPrecision(13)
  }
  return v.normalize('NFKC').trim()
 }
 let t=v.normalize('NFKC').toLowerCase().replace(/[\s,]/g,'')
 if(s===1)t=v.trim().toLowerCase().replace(/^the\s+/,'').replace(/\s+/g,' ')
 if(s===2&&/^\d+(\.\d+)?$/.test(t))return String(Number(t))
 if(s===5)t=t.replace(/^(.+)\((\d+년)\)$/,'$2$1')
 return t
}
export function matches(s,answer,options){
 return options.map((o,i)=>equivalent(s,o)===equivalent(s,answer)?i:-1).filter(i=>i>=0)
}
export function auditChoice(r,t){
 if(!t||!t.verdict||t.question!==r.ref.question||t.material!==r.material||
    ![t.a,t.b].includes(r.ref.alternative)||![t.a,t.b].includes(r.ref.answer))return false
 const m=matches(r.s,solve(r),[t.a,t.b])
 return m.length===1&&t.verdict===['A','B'][m[0]]
}
export function change(b,role,s,{action,no,n,note='',confirmed=false,override=false},lab){
 const comment=typeof note==='string'?note.trim().slice(0,300):''
 if(!Number.isInteger(s)||!subjects[s])return false
 if(role==='student'){
  if(action==='start')return b.start(s,false,n,b.weakSkill(s)??0)
  if(action==='answer'){
   const set=b.data.sessions[s]
   return !!set&&set.cursor===no&&b.answer(s,no,n)
  }
  if(action==='next'){
   const set=b.data.sessions[s]
   if(!b.valid(set)||!set.refs[no])return false
   set.cursor=no;return true
  }
  const a=attempts(b,s,'me').find(t=>t.no===no)
  if(action!=='report'||!a||ticket(b,a)||!comment)return false
  b.data.cases.unshift({id:a.id,v:a.v,no,s,comment,state:'open',at:new Date().toISOString()})
  return true
 }
 if(role!=='review'||!comment||confirmed!==true)return false
 const ai=b.rows.find(r=>r.s===s&&r.draft)
 if(action==='approve'&&!crossAudit(ai,lab)&&override!==true)return false
 if(['edit','approve','discard'].includes(action))
  return b.commit(ai.id,action,{v:no,comment,d:ai.ref,source:true,content:true})
 const c=b.data.cases.find(c=>c.no===no&&c.s===s&&c.state==='open')
 if(!c||!['rekey','both','void','reject'].includes(action))return false
 const affected=b.data.attempts.filter(a=>sameVersion(a,c))
 const r=b.lookup.get(c.id)
 if(action==='rekey'&&!affected.some(a=>a.key!==correctIndex(a.id)))return false
 if(['rekey','both'].includes(action)&&!affected.every(a=>{
  const m=matches(s,solve(r),a.options)
  return a.material===r.material&&a.question===r.ref.question&&a.source===r.ref.source&&
    (action==='both'?m.length===2:m.length===1&&m[0]===correctIndex(r.id))
 }))return false
 const users=[...new Set(affected.map(a=>a.user))]
 const before=users.map(u=>score(b,s,u))
 Object.assign(c,{key:correctIndex(c.id),state:action,note:comment,closed:new Date().toISOString(),affected:affected.length})
 refreshError(b,c.id)
 for(const u of users){
  if(u==='me')continue
  const errors=(b.data.otherMistakes??={})[u]??={}
  const latest=b.data.attempts.findLast(a=>a.user===u&&a.id===c.id&&result(b,a)!==null)
  if(latest&&!result(b,latest))errors[c.id]=true
  else delete errors[c.id]
 }
 c.notices=users.map((user,i)=>({user,before:before[i],after:score(b,s,user)}))
 return true
}
const safe=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(a,t,no=0,n=0,k='')=>`<button data-r="${a}" data-no="${no}" data-value="${n}" class="${k}">${safe(t)}</button>`
const panel=t=>'<section class="box pad">'+t+'</section>'
const split=(a,b)=>'<div class="plans">'+panel(a)+panel(b)+'</div>'
const controls='<label>검토 근거<input id="reason" maxlength="300" placeholder="정답과 출처를 확인한 근거를 적어 주세요"></label><label><input type="checkbox" id="confirmed"> 원자료와 모든 보기를 직접 대조했어요.</label>'
const roles={student:'학생',review:'신고 검토',parent:'부모 보고서',ai:'AI 검증',cross:'강의 교차 검증',quality:'자동 수정'}
export function repairView(b,role,s,tab,lab,local=false,focus=0){
 const viewer=role==='review'&&['ai','cross','quality'].includes(tab)?tab:role
 const nav=local?Object.keys(roles).map(k=>button(k,roles[k],0,0,k===viewer?'active':'')).join(''):
 role==='review'?button('quality','자동 수정')+button('cross','강의 교차 검증')+button(viewer==='ai'?'review':'ai',viewer==='ai'?'신고 검토':'AI 검증'):''
 const head=`<header><strong><i>h</i> H:Study <span>${roles[viewer]}</span></strong><nav>${nav}${local?button('back','문제은행'):button('reload','새로고침')}</nav></header>
 <main><div class="subjects">${subjects.map((t,i)=>button('subject',t,i,0,s===i?'current':'')).join('')}</div>`
 const list=attempts(b,s,'me').reverse(),cases=b.data.cases.filter(c=>c.s===s)
 const heading=t=>'<div class="heading"><h1>'+t+'</h1><small>'+subjects[s]+' · '+(local?'로컬 체험':'역할별 서버')+'</small></div>'
 const weak=b.weakSkill(s),plan=b.plan(s,false,15,weak??0)
 const latest=new Map()
 for(const a of list)if(!latest.has(a.id)&&result(b,a)!==null)latest.set(a.id,a)
 const misses=[...latest.values()].filter(a=>!result(b,a))
 const notices=cases.map(c=>{
  if(!list.some(a=>sameVersion(a,c)))return ''
  const msg=c.notices?.find(x=>x.user==='me')
  return '<p class="material">'+c.id+' · v'+c.v+'　'+decisions[c.state]+'<br>'+(msg?safe(msg.before+' → '+msg.after)+' · '+safe(c.note):'기존 점수는 잠정 유지하고 추천에서 제외했어요.')+'</p>'
 }).join('')
 const stats=`<small>전체 제출 · 정답 / 유효 응답</small><h1 id="score">${score(b,s,'me')}</h1>
 <h2 id="miss">오답 ${misses.length}개</h2>${misses.map(a=>a.id+' · '+skills[s][b.lookup.get(a.id).skill]).join('<br>')}
 <p>추천 기준　<b id="weak">${weak===null?'기본 연습':skills[s][weak]}</b></p>
 <small id="suggest">${plan.refs.slice(0,3).map(t=>t.id).join(' · ')||'승인 문항 부족'}</small>`
 const detail=a=>`<small>${a.id} · v${a.v}　제출 #${a.no}</small><p class="material">${safe(a.material)}</p><h2>${safe(a.question)}</h2><p>${a.options.map((o,i)=>(i?'② ':'① ')+safe(o)+(a.choice===i?' (선택)':'')).join('　')}</p><small>${safe(a.source)}</small>`
 let body=''
 if(viewer==='parent')body=heading('자녀의 문제은행 성적')+split(stats,'<h2>채점 변경 알림</h2>'+(notices||'<p>변경 내역이 없어요.</p>'))
 if(viewer==='student'){
  const a=list.find(x=>x.no===focus)||list[0],c=a&&ticket(b,a)
  const set=b.data.sessions[s]
  let exercise=''
  if(b.valid(set)){
   const i=set.cursor,id=set.refs[i].id,r=b.lookup.get(id),d=b.get(id).d
   exercise=panel('<b>'+id+'　'+(i+1)+' / '+set.n+'</b><p>'+safe(r.material)+'</p><h2>'+safe(d.question)+'</h2>'+
    (i in set.answers?'제출했어요.':[0,1].map(n=>button('answer',n===correctIndex(id)?d.answer:d.alternative,i,n)).join(''))+
    (i?button('next','이전',i-1):'')+(i+1<set.n?button('next','다음',i+1):''))
  }
  body=heading('내 풀이 기록')+exercise+split(a?detail(a)+'<p><b id="grade">'+(result(b,a)===null?'채점 제외':result(b,a)?'정답':'오답')+'</b>　'+(c?decisions[c.state]:'')+'</p>'+
   (c?'':('<label>신고 사유<input id="reason" maxlength="300" placeholder="어떤 부분이 잘못됐나요?"></label>'+button('report','문제 신고',a.no,0,'primary'))):'제출한 답이 없어요.',
   stats+'<p class="row">'+[15,30].map(n=>button('start',n+'문항 새로 풀기',0,n)).join('')+'</p>'+notices)+
   '<p class="row">'+list.map(x=>button('pick',x.id+' #'+x.no,x.no,0,x===a?'active':'')).join('')+'</p>'
 }
 if(viewer==='review'){
  const c=cases.find(x=>x.no===focus)||cases.find(x=>x.state==='open')||cases[0]
  body=heading('신고 검토와 재채점')
  if(c){
   const a=list.find(x=>x.no===c.no),r=b.lookup.get(c.id)
   const affected=b.data.attempts.filter(x=>sameVersion(x,c))
   body+=split(detail(a)+'<p>신고 사유　'+safe(c.comment)+'</p><p>최초 채점 기준　'+safe(a.options[a.key])+'</p>',
    '<span class="chip">'+decisions[c.state]+' · '+affected.length+'건</span><h2>독립 검산　'+safe(solve(r))+'</h2><p>'+safe(r.ref.reason)+'</p>'+
    (c.state==='open'?controls+'<div class="row">'+
    (matches(s,solve(r),a.options).length===2?button('both','복수 정답 인정',c.no,0,'primary'):affected.some(t=>t.key!==correctIndex(t.id))?button('rekey','정답 정정',c.no,0,'primary'):'')+
    button('void','문항 무효',c.no,0,'danger')+button('reject','기존 채점 유지',c.no)+'</div>':
    '<p>'+safe(c.note)+'</p>'+c.notices.map((x,i)=>'<p>학생 '+(i+1)+'　'+x.before+' → '+x.after+'</p>').join('')))+
    '<p class="row">'+cases.map(x=>button('pick',x.id+' · '+decisions[x.state],x.no)).join('')+'</p>'
  }else body+=panel('접수된 신고가 없어요.')
 }
 if(viewer==='quality')body=qualityPanel(lab.quality,s,focus)
 if(viewer==='cross')body=heading('강의 교차 검증')+crossPanel(lab.cross,s,focus)
 if(viewer==='ai'){
  const r=b.rows.find(x=>x.s===s&&x.draft),x=b.get(r.id),d=x.d
  const [ref,raw,dual]=[0,1,2].map(j=>lab.assessment.find(t=>t.id===r.id+'-'+j))
  const blind=lab.review[r.id.slice(0,2)],w=lab.writer.find(t=>t.subject===subjects[s])
  const issues=checkItem(r,d)
  const audit=crossAudit(r,lab)?'기준안 검산 일치':'검토 AI 불일치 · 사람이 직접 재검증해야 해요'
  const verdict=t=>safe(t.verdict||'응답 실패')
  body=heading('출제와 독립 검토')+split(
   '<small>문제은행 · Apple 출제 / 별도 세션 검토</small><p class="material">'+safe(r.material)+'</p><h2>'+safe(d.question)+'</h2><p>출제 답　'+safe(d.answer)+'　다른 보기　'+safe(d.alternative)+'</p><small>'+safe(d.source)+'</small><p>검산　'+safe(solve(r))+' · '+safe(r.ref.reason)+'</p><p>초안 검토　A '+safe(raw.a)+' / B '+safe(raw.b)+' → '+verdict(raw)+'</p><p>기준안　'+verdict(ref)+' · 복수 정답 시험　'+verdict(dual)+' · 규칙 검사 '+matches(s,solve(r),[dual.a,dual.b]).length+'개 정답</p>',
   '<p>Qwen 기준안 검토　'+safe(lab.cross.bankReview.find(t=>t.id===r.id+'-0')?.verdict)+'</p><p><b>'+audit+'</b></p><span class="chip">'+r.id+' · v'+x.v+'　'+({pending:'검토 대기',approved:'승인',discarded:'폐기'})[x.status]+'</span><p>'+safe(issues.join(' · ')||(x.status==='pending'?'기준안 일치 · 승인 전 근거를 직접 확인해 주세요.':x.log.at(-1).comment))+'</p>'+
   (x.status==='pending'?controls+(!issues.length&&!crossAudit(r,lab)?'<label><input id="override" type="checkbox"> AI 불일치 원인을 재검산하고 근거를 기록했어요.</label>':'')+'<div class="row">'+(issues.length?button('edit','기준안으로 수정',x.v):button('approve','검토 후 승인',x.v,0,'primary'))+button('discard','폐기',x.v)+'</div>':'')+
   '<hr><small>별도 표본 · Apple 출제 / Codex 블라인드 검토 · 출제 제외</small><p>'+safe(w.material)+'<br>'+safe(blind[0])+'</p><b>A '+safe(blind[1])+'　B '+safe(blind[2])+' → '+blind[3]+'</b><p>'+safe(blind[4])+'</p>')
 }
 return head+body+'<p role="alert" id="warning"></p><footer>목업 · '+(['cross','quality'].includes(viewer)?'검증 표본은 학생 문제집에 들어가지 않아요. ':b.data.seeded?'채점 오류를 심은 가상 학생 자료예요. ':'')+'알림은 화면에서만 보여요.</footer></main>'
}

export function crossAudit(r,lab){
 return auditChoice(r,lab?.assessment?.find(t=>t.id===r.id+'-0'))&&
  auditChoice(r,lab?.cross?.bankReview?.find(t=>t.id===r.id+'-0'))
}
function crossPanel(data,s,focus){
 const subject=subjects[s],source=data.lessons.find(l=>l.subject===subject)
 const rows=data.rows.filter(t=>t.subject===subject)
 const original=rows.filter(r=>r.group==='generated')
 const label=v=>({A:'A',B:'B',both:'복수 정답',none:'정답 없음',error:'응답 형식 오류'})[v]||'미검증'
 if(!source||!original.length)return panel('강의 또는 출제 결과가 없어 보류했어요.')
 const selected=rows[focus]||rows[0]
 const unit={speed:' m/s',density:'명/km²',points:'%p',growth:'%',count:'명',gap:'년',roots:'개'}
 const reference=Array.isArray(selected.expected)?selected.expected.join(' / '):
  selected.type==='speed'&&selected.data.u==='km/h'?selected.expected*3.6+' km/h ('+selected.expected+' m/s)':selected.expected+(unit[selected.type]||'')
 const diagnostic=selected.rule==='both'?'두 보기가 모두 맞아 단일 정답으로 낼 수 없어요.':
  selected.rule==='none'?({density:'숫자가 맞아도 명/km² 단위가 빠지면 보류해요.',points:'두 비율의 차이는 %p로 표시해야 해요.',growth:'전년도 인구를 분모로 증가율을 계산해요.',pronoun:'문장에 맞는 관계대명사가 보기에 없어요.'}[selected.type]||'검산값에 맞는 보기가 없어요.'):
  selected.rule!==selected.key?'제시 정답과 검산 결과가 달라요.':selected.review!==selected.key?'검토 모델과 검산 결과가 달라요.':'정답이 일치해요. 해설은 별도로 확인해 주세요.'
 const status=selected.pass?'일치 · 해설 검토 대기':'보류 · 학생 배포 차단'
 return '<p><b>'+safe(source.title)+'</b><br><small>화면 단서　'+safe(source.frames.map(f=>Math.round(f.end)+'초 '+(f.tags||'미검출')).join('　·　'))+'</small></p>'+
 '<div class="row">'+rows.map((r,i)=>button('pick',i<original.length?'생성 '+(i+1):'대조 '+(i-original.length+1),i,0,r===selected?'active':'')).join('')+'</div><br>'+
 split('<small>'+(selected.group==='generated'?'Apple Foundation Models · 강의 주제 기반 연습':'검산용 대조 문항 · 직접 구성')+'</small><p class="material">'+safe(selected.question)+'</p>'+
 selected.options.map((o,i)=>'<h2>'+['A','B'][i]+'　'+safe(o)+'</h2>').join('')+'<p>제시 정답　'+selected.key+'</p><small>'+safe(selected.reason)+'</small>',
 '<span class="chip">'+status+'</span><h2>검산 기준　'+safe(reference)+'</h2><p>보기별 규칙 검산　<b>'+label(selected.rule)+'</b></p>'+
 '<p>'+diagnostic+'</p><p>Qwen 독립 검토　<b>'+label(selected.review)+'</b></p><p class="material">'+safe(selected.output)+'</p><small>'+safe(data.model)+' · Mac 로컬 실행</small>')+
 '<p>생성 '+original.length+'건　·　보류 '+original.filter(t=>!t.pass).length+'건　·　두 검사를 통과해도 해설과 출처를 확인한 뒤 승인해요.</p>'
}

function qualityPanel(data,s,focus){
 const all=data.results,items=all.filter(r=>r.before.subject===subjects[s])
 const lesson=data.lessons.find(l=>l.subject===subjects[s])
 const index=Number.isInteger(focus)&&focus>=0&&focus<12?focus%3:0
 const stage=Number.isInteger(focus)&&focus>=0&&focus<12?Math.floor(focus/3):0
 const selected=items[index],pos=all.indexOf(selected)
 const drafts=all.map(r=>r.guided)
 const phases=['최초 출제','정답 선계산','자동 수정','전체 재검증']
 const current=stage===0?all.map(r=>r.before):drafts
 const corrected=stage>=2?repairBatch(drafts).rows:current
 const issues=inspectBatch(corrected)
 if(stage===3)corrected.forEach((r,i)=>{
  if(signature(r)!==signature(all[i].final)||!agrees(r,all[i].review)||!agrees(r,data.repeat.reviews[i])||data.repeat.reviews[i].options[0]!==all[i].review.options[1])issues[i].push('독립 검토 보류')
 })
 const t=corrected[pos],errors=issues[pos],count=issues.filter(e=>e.length).length
 const cardBody='<small>'+safe(t.id)+' · '+safe(t.skill)+'</small><h2>'+safe(t.question)+'</h2>'+
 (t.missing?'<p>모델이 문항을 생성하지 못했어요.</p>':'<p class="material">정답　<b>'+safe(t.answer)+'</b>　　 오답　'+safe(t.alternative)+'</p><b>해설</b><p>'+safe(t.reason)+'</p>')
 const previous=selected.guided
 const updates=[['question','발문'],['answer','정답'],['alternative','오답'],['reason','해설']].filter(([k])=>t[k]!==previous[k]).map(([,name])=>name)
 const key=stage===0?'before':'guided'
 const audit=data.audit?.[t.id]?.[key]
 const labels=audit?.snapshot===signature(t)?audit.issues:null
 const detail=stage<2?'<p>개별 점검　<b>'+safe(labels?(labels.join(' · ')||'문제 없음'):'미검토')+'</b></p><small>기준안과 표현이 다르면 별도 확인해요. 자동 보류 수와 오류 수는 다를 수 있어요.</small>':
 '<p>'+(previous.missing?'생성 실패 · 사전 작성 문항으로 대체':previous.skill!==t.skill?'숫자만 다른 문항을 다른 유형으로 교체':'기준안으로 수정 · '+(updates.join(' · ')||'변경 없음'))+'</p>'+
 (stage===2?'<small>수정 전 해설</small><p>'+safe(previous.reason||'생성 실패')+'</p>':'<small>Qwen3 독립 검토 · 정답 비공개</small><p>A　'+safe(selected.review.options[0])+'　 B　'+safe(selected.review.options[1])+'</p><p>검토 판정　<b>'+safe(selected.review.verdict)+'</b> · 보기 반전　<b>'+safe(data.repeat.reviews[pos].verdict)+'</b> · '+(!errors.length?'2회 일치':'근거 재확인')+'</p>')
 const summary=stage<2&&all.every(r=>data.audit?.[r.before.id]?.[key]?.snapshot===signature(r[key]))?'개별 점검 오류 '+all.filter(r=>data.audit[r.before.id][key].issues.length).length:'자동 검사 보류 '+count
 const next=stage<3?button('pick',phases[stage+1]+' →',index+(stage+1)*3,0,'primary'):button('pick','처음부터 비교',index)
 return '<div class="heading"><h1>생성 문항 재검증</h1><small>6과목 전체 · '+summary+' / '+all.length+'</small></div><p>'+safe(lesson.title)+'</p>'+
 '<div class="row">'+items.map((r,i)=>button('pick',(i+1)+'번',i+stage*3,0,index===i?'active':'')).join('')+'</div><p class="row">'+phases.map((v,i)=>button('pick',(i+1)+'　'+v,index+3*i,0,i===stage?'active':'')).join('')+'</p>'+
 split(cardBody,'<small>발문 · 정답 · 해설 · 오답 · 중복</small><h2>'+safe(errors.join(' / ')||(stage===3?'재검증 통과 · 배포 전 검토 대기':'규칙 통과'))+'</h2>'+detail+next)
}
