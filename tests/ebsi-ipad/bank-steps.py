import json,sys
steps=[]
pre="""(()=>{const el=(a,n)=>document.querySelector(($('dlg').open?'dialog ':'#app ')+'[data-act="'+a+'"]'+(n===undefined?'':'[data-n="'+n+'"]'))
const click=(a,n)=>{const b=el(a,n);if(!b||b.disabled||!b.getClientRects().length)throw Error(a+'/'+n);b.click()}
const expect=(v,msg)=>{if(!v)throw Error(msg)}
const ai=()=>items()[0],set=()=>bank.data.sessions[s],included=()=>set().refs.some(t=>t.id===ai().id)
"""
def step(name,code):
 steps.append(pre+code+"""
const p=set()
return JSON.stringify({name:'"""+name+"""',subject:subjects[s],mode,width:innerWidth,overflow:document.body.scrollWidth-innerWidth,status:status(ai()),v:bank.get(ai().id).v,available:bank.pool(s).length,issues:checkItem(ai(),bank.get(ai().id).d),valid:bank.valid(p),n:p?.n,weak:p?.weak,quota:p?.quota,ids:p?.refs.map(t=>t.id),hits:p?.refs.filter(t=>bank.lookup.get(t.id).skill===p.weak).length})
})()""")
step('대기',"""localStorage.removeItem(key);bank.data.changes={};bank.data.mistakes={};bank.data.sessions={};render();expect(bank.pool(0).length===54,'initial')""")
for i in range(6):
 step('초안',f"""click('review');click('subject',{i});expect(el('approve').disabled&&!bank.eligible(ai().id),'pending');expect(!bank.plan(s,false,30,0).refs.some(t=>t.id===ai().id),'leak')""")
 if i in [1,2,3,4]:
  step('수정',"""click('edit');click('reference');expect($('f-answer').value===solve(ai()),'reference')""")
  step('재검토',"""click('commit','edit');expect(!bank.eligible(ai().id)&&el('approve').disabled,'recheck')""")
 step('근거',"""click('source');expect($('dlg').open,'evidence')""")
 step('확인',"""click('sourceAccept');expect(el('approve').disabled,'unchecked');$('contentOK').click();$('override')?.click();expect(!el('approve').disabled,'blocked')""")
 step('승인',"""click('approve');$('comment').value='문항·해설·자료 대조 완료';click('commit','approve');expect(bank.eligible(ai().id),'approval')""")
 step('기초 15',"""click('plan');click('level',0);click('size',15);click('weak',ai().skill);click('start');expect(bank.valid(set())&&included()&&set().n===15,'15')""")
 step('실제 오답',"""const j=set().refs.findIndex(t=>bank.lookup.get(t.id).skill===(ai().skill+1)%3);click('at',j);click('answer',1-correctIndex(set().refs[j].id));click('plan');expect(track()===(ai().skill+1)%3,'error')""")
 step('심화 30',"""click('level',1);click('size',30);click('start');click('replace');expect(included()&&bank.valid(set())&&set().n===30&&set().weak===(ai().skill+1)%3,'30');click('at',29)""")
 step('출처 변경',"""click('review');click('filter','approved');click('select',ai().id);click('edit');$('f-source').value='다른 자료';$('comment').value='출처 변경 검증';click('commit','edit');expect(!bank.valid(set())&&!bank.eligible(ai().id)&&el('approve').disabled,'revoke')""")
 step('기존 세트 차단',"""click('plan');expect(!el('resume'),'stale')""")
 step('폐기',"""click('review');click('discard');$('comment').value='출처 불일치';click('commit','discard');expect(status(ai())==='discarded'&&!bank.eligible(ai().id),'discard');click('audit')""")
 step('재편성',"""click('close');click('plan');click('start');expect(bank.valid(set())&&!included(),'exclude')""")
for i in range(6):
 for high in [0,1]:
  for n in [15,30]:
   step('수준 교차 확인',f"click('plan');click('subject',{i});click('level',{high});click('size',{n});click('start');click('replace');expect(bank.valid(set())&&!included()&&set().n==={n}&&Number(set().high)==={high},'cross')")
step('부족 차단',"""click('review');click('filter','approved');for(let i=0;i<5;i++){click('discard');$('comment').value='수량 부족 시험';click('commit','discard');click('filter','approved')}click('plan');click('level',0);click('size',30);expect(el('start').disabled,'shortage')""")
json.dump(steps,open(sys.argv[1],'w'))
print(len(steps)-1)
