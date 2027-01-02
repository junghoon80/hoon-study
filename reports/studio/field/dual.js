let group=-1,chosen=0
function render(){
 const items=data.filter(r=>group<0||+r.t.lecture[0]===group)
 const r=items[chosen],{t,errors,ref,source,review,blind,fix,numeric}=r
 const count=items.filter(v=>!v.errors.length).length
 const result=m=>esc(m.answer||m.status||'누락')
 root.innerHTML='<header><strong><i>h</i> H:Study　검토실</strong>관리자용 로컬 기록 · 학생 배포 제외</header><main><div class="subjects">'+['전체',...labels].map((l,i)=>btn('subject',l,i-1,i-1===group?'current':'')).join('')+'</div><h1>재심과 추가 문항　통과 '+count+' · 보류 '+(items.length-count)+'</h1><div class="paper review">'+box('<small>주황색은 보류예요</small><div class="fills">'+items.map((v,i)=>btn('pick',v.t.id,i,i===chosen?'active':v.errors.length?'hold':'done')).join('')+'</div>')+box('<small>#'+t.id+'　'+labels[t.lecture[0]]+' · '+(t.type||'선택형')+'</small><h2>'+esc(t.q)+'</h2>'+figure(t)+'<p class="material"><b>'+(errors.length?'보류 · '+esc(errors.join(' / ')):'통과')+'</b><br>검산값 '+esc(t.a)+'　·　대조 보기 '+esc(t.b)+'<br>'+esc(t.why)+'</p>'+(fix?'<p>Qwen 초안 '+esc(numeric.value)+' → '+esc(fix.value)+' · '+(fix.repaired?'형식·값 재계산':'유지')+'</p>':'')+review.models.map((m,i)=>'<p><b>'+(i?'Qwen3 4B':'Apple Foundation Models')+'　'+(blind?result(blind.models[i])+' → ':'')+result(m)+'</b><br>'+esc(m.detail)+(r.retry?'<br>재검토 '+result(r.retry.models[i])+' · '+esc(r.retry.models[i].detail):'')+'</p>').join('')+'<a href="'+ref.url+'">'+esc(ref.source)+' ↗</a>　<a href="'+source.url+'">EBSi '+Math.floor(t.start)+'초 부근 ↗</a><p>'+esc(ref.rule)+'</p>')+'</div></main>'
}
root.onclick=e=>{const b=e.target.closest('button');if(!b)return
 if(b.dataset.k==='subject'){group=+b.dataset.i;chosen=0}else chosen=+b.dataset.i
 render()
}
render()
