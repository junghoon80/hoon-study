// Independent numeric invariants for the finite set of registered explanation formats.
// Free text still requires a reviewer. An unfamiliar equation cannot pass by default.
export function proofValid(t){
 const q=t.question,r=t.reason
 const numbers=s=>s.replaceAll('²','').match(/\d+(?:\.\d+)?/g)?.map(Number)||[]
 const [a,b,c,d]=numbers(q)
 const [x,y,z,w,u,v]=numbers(r)
 const near=(p,q)=>Math.abs(p-q)<1e-9
 switch(t.skill){
  case '근거 추출':return a===x&&b===y&&b<=a
  case '근거 범위':return x===a&&y===b&&r.includes('전교생')&&r.includes('없어요')
  case '주장 구분':return q.includes('늘려야 한다')&&r.includes('좌석 확대')&&r.includes('관찰 결과')
  case '사람 주격':return q.includes('___ teaches')&&r.includes('teaches의 주어')&&r.includes('주격 who')
  case '사물 주격':return q.includes('watch, ___ stopped')&&r.includes('사물')&&r.includes('stopped의 주어')&&r.includes('which')
  case '소유격':return q.includes('___ novel')&&r.includes('novel')&&r.includes('소유격 whose')
  case '교점 수':return x===a&&y===4&&z===b&&x*x-y*z===w&&w>u&&u===0&&v===2
  case '대칭축':return 2*x===a&&x*x-y===b&&z===x
  case '최솟값':return x===0&&y===a&&z===0&&w===b
  case '속력':return a===x&&b===y&&near(x/y,z)&&w===z&&u===3.6&&near(w*u,v)
  case '거리':return x===a&&y===3.6&&near(x/y,z)&&w===b&&w*60===u&&v===z&&numbers(r)[6]===u&&numbers(r)[7]===z*u
  case '시간':return x===b&&x*1000===y&&z===y&&w===a&&z/w===u
  case '밀도':return a===x&&y===x*10000&&y===z&&w===b&&z/w===u
  case '증가율':return a<c&&x===d-b&&y===b&&z===d&&w===b&&u===b&&v===100&&near((z-w)/u*v,numbers(r)[6])
  case '비율 차':return a<c&&x===d&&y===b&&x-y===z&&r.includes(z+'%p')
  case '연도 차':return b===x&&a===y&&x-y===z
  case '사건 순서':return a===x&&b===y&&x<y&&r.includes('운요호 사건이 먼저')
  case '사건 식별':return q.includes('일본과 맺은 강화도 조약')&&r.includes('강화도 조약의 상대국은 일본')&&r.includes('상대국은 미국')
  default:return false
 }
}
