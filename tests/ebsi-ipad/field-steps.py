import json,sys
steps=[]
def step(code):
 steps.append("""(()=>{
 const ck=(v,m)=>{if(!v)throw Error(m+' '+document.body.innerText.slice(0,90))}
 const click=(k,i)=>{const b=document.querySelector('[data-k="'+k+'"]'+(i===undefined?'':'[data-i="'+i+'"]'));ck(b&&!b.disabled&&b.getClientRects().length,k+'/'+i);b.click()}
 const size=()=>ck(innerWidth>innerHeight&&document.body.scrollWidth<=innerWidth,'size')
 """+code+"""
 size()
 return JSON.stringify({s,mode,n,at,width:innerWidth,height:innerHeight,ids:mode==='study'?sets[s][n]:[],text:document.body.innerText})
 })()""")
for s in range(6):
 step(f"click('subject',{s});ck(document.body.innerText.includes('30 / 30'),'available')")
 step("click('audit');for(let i=0;i<30;i++){click('at',i);size();ck(document.body.innerText.includes('부근')&&!document.body.innerText.includes('보류'),'citation')}click('filter')")
 for n in [15,30]:
  step(f"""click('list');localStorage.removeItem('hs-field-1-'+s+'-{n}');click('start',{n});const ids=sets[s][n];ck(ids.length===n&&new Set(ids).size===n,'count')
  for(let j=0;j<3;j++)ck(ids.filter(id=>rows[id-1].lecture===String(s)+j).length===n/3,'mix')
  ck(!document.body.innerText.includes('부근'),'hidden')""")
  step("""for(let i=0;i<n;i++){
   click('at',i);size()
   const r=rows[sets[s][n][i]-1]
   ck(!r.errors.length&&document.body.innerText.includes(r.q),'item')
   click('answer',i%2);size()
   ck(document.body.innerText.includes(r.why)&&document.body.innerText.includes('부근'),'reason')
  }""")
  step(f"""click('list');click('start',{n});ck(at===n-1&&Object.keys(answers).length===n,'resume')""")
json.dump(steps,open(sys.argv[1],'w'))
print(len(steps)-1)
