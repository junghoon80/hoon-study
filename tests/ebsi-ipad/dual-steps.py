import json,sys
steps=[]
def step(js):
 steps.append("""(()=>{const el=(k,i)=>document.querySelector('[data-k="'+k+'"]'+(i===undefined?'':'[data-i="'+i+'"]')),tap=(k,i)=>el(k,i).click(),check=(x)=>{if(!x)throw Error('검사 실패 '+document.body.innerText.slice(0,90))},txt=()=>document.body.innerText;"""+js+""";return JSON.stringify({width:innerWidth,height:innerHeight,text:txt()})})()""")
if sys.argv[2]=='field':
 step("check(innerWidth>innerHeight);check(!el('audit'));check(!data.rows.some(t=>[4,9,15,21,22,23,30,37,49,60,69,72,86,125,126,150,159,175,182,183,186].includes(t.id)));localStorage.setItem('hs-field-2-0-15',JSON.stringify({version:'4',at:4,answers:{4:'유음'}}))")
 for i in range(6):
  step(f"tap('subject',{i});check(el('start',30).disabled==={str(i!=3).lower()});if(el('start',30).disabled){{tap('start',30);check(!n)}}")
  for k in ([15,30] if i==3 else [15]):
   step(f"""if(n)tap('list');tap('start',{k});check(list().length==={k});check(!answers[4]);for(let j=0;j<{k};j++){{tap('at',j);check(txt().includes('#'+list()[j].id));if(el('answer',0)&&!el('answer',0).disabled)tap('answer',j%2);check(txt().includes(list()[j].why))}};tap('list');tap('start',{k});check(at==={k-1});check(txt().includes(list()[at].why))""")
 step("tap('subject',3);tap('start',6);tap('at',0);check(list().length===3);let a=document.querySelector('textarea');if(!a.readOnly){a.value='|-3| × 5 = 15 m';a.dispatchEvent(new Event('input',{bubbles:true}));tap('submit')}check(txt().includes('스스로'))")
 step("tap('list');tap('start',6);check(document.querySelector('textarea').value.includes('15 m'));tap('at',1);check(txt().includes('#184'))")
 step("tap('at',1);check(document.querySelector('line').getAttribute('y1')==='79');check(document.querySelector('line').getAttribute('y2')==='133')")
 step("tap('at',2);check(document.querySelector('circle'));check(document.querySelector('svg').getBoundingClientRect().width>0);check(txt().includes('3 m/s'))")
else:
 step("check(data.length===36);check(data.filter(r=>r.errors.length).length===21);for(let j=0;j<36;j++){tap('pick',j);check(txt().includes(data[j].t.q));check(document.querySelectorAll('a').length===2)}")
 for j in (86,181,183,185,186):
  step(f"tap('pick',data.findIndex(r=>r.t.id==={j}));check(txt().includes('#{j}'))")
json.dump(steps,open(sys.argv[1],'w'))
print(len(steps)-1)
