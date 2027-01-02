// A reviewed activity is bound to an observed topic. No transcript or model output is executed.
const lessonUnits=['논증과 글쓰기','관계대명사','이차방정식과 이차함수','속력과 속도','세계의 인구와 인구 문제','강화도 조약']
const lectureTerms=['논증','관계대명사','이차함수','속력','인구','강화도']
function subjectPack(k,variant=0){
 const source=subjectSources[k]
 if(!source?.title.includes(lectureTerms[k]))return null
 const pick=(title,options,key,why)=>({title,options,key,why,kind:'선택'})
 const number=(title,key,unit,why)=>({title,key,unit,why,kind:'계산'})
 const open=(title,why)=>({title,why,kind:'서술'})
 const pack=(material,items)=>({material,items,at:0,variant})
 if(k===0)return pack(['학교 도서관은 시험 기간에 한 시간 더 열어야 한다.','지난 시험 기간, 폐관 시각에 남은 학생 60명 중 42명이 더 공부할 곳을 찾는다고 답했다.','다만 늦은 시간의 안전과 운영 인력을 점검해야 한다.'],[
  pick('글쓴이의 주장이 담긴 문장을 고르세요.',['첫째 문장','둘째 문장','셋째 문장'],0,'첫 문장이 운영 시간 연장이라는 제안을 담고 있어요.'),
  pick('연장 수요의 근거가 되는 문장을 고르세요.',['첫째 문장','둘째 문장','셋째 문장'],1,'42명의 응답은 더 공부할 공간에 대한 수요를 보여 줘요.'),
  pick('조사 결과를 해석할 때 주의할 점은 무엇인가요?',['표본이 전교생을 대표하지 않을 수 있어요.','응답자가 한 명도 없어요.'],0,'폐관 때까지 남은 학생만 조사했어요.'),
  number('조사에 참여한 학생 중 더 공부할 곳을 찾는 학생의 비율은 몇 %인가요?',70,'%','42 ÷ 60 × 100 = 70%예요.'),
  open('세 번째 문장의 우려에 답하는 방안을 한 문장으로 쓰세요.','안전이나 운영 인력 문제를 직접 다뤘나요? 예를 들어 감독 인력이 확보된 날만 시범 운영할 수 있어요.')])
 if(k===1)return pack('The girl who won the race is my sister. The boy who held the flag is my cousin.',[
  {...pick('음성을 듣고 경주에서 우승한 사람이 화자와 어떤 관계인지 고르세요.',['사촌','여자 형제','친구'],1,'첫 문장의 who won the race가 the girl을 꾸미고, 그 소녀는 화자의 여자 형제예요.'),kind:'듣기'},
  pick('두 번째 문장에서 who가 가리키는 것은 무엇인가요?',['the flag','my sister','the boy'],2,'깃발을 든 주체인 the boy를 가리켜요.'),
  pick('첫 문장의 who를 대신할 수 있는 말을 고르세요.',['that','whose','whom'],0,'사람을 수식하는 제한적 관계절의 주어 자리예요.'),
  {...open('The girl sang. She is my friend. 두 문장을 who로 연결하세요.','The girl who sang is my friend. 두 사실과 관계절의 주어를 확인해요.'),kind:'영작'},
  {kind:'말하기',title:'첫 문장을 따라 읽고 기준 음성과 비교하세요.',why:'who won the race를 한 덩어리로 읽고 sister가 분명하게 들리는지 확인해요.'}])
 if(k===2){
  const rows=practiceData['40-30']
  return pack('이차함수와 직선의 교점',[0,1,8,13,14].map(i=>({...number(rows[i].prompt,rows[i].answer,'',rows[i].steps.join(' ')),hint:rows[i].hint})))
 }
 if(k===3){
  const t=5,d=variant?30:20,v=d/t
  return pack({t,d},[
   number('처음 5초 동안 평균 속력은 몇 m/s인가요?',v,'m/s',d+' m ÷ 5 s = '+v+' m/s예요.'),
   pick('그래프에서 멈춰 있던 구간을 표시하세요.',['0~5초','5~10초'],1,'누적 이동 거리가 일정한 수평 구간이에요.'),
   number('처음부터 10초까지의 평균 속력을 구하세요.',d/10,'m/s','정지 시간도 전체 시간에 포함해요. '+d+' ÷ 10 = '+d/10+'예요.'),
   number('처음 5초 동안의 평균 속력을 km/h로 나타내세요.',v*3.6,'km/h','1 m/s = 3.6 km/h이므로 '+v+' × 3.6 = '+(v*3.6).toFixed(1)+'예요.'),
   pick('이 자료만으로 판단할 수 없는 것은 무엇인가요?',['총 이동 거리','정지한 시간','운동 방향'],2,'누적 이동 거리에는 방향 정보가 없어요. 속도에는 방향이 필요해요.')])
 }
 if(k===4){
  const data=variant?[[180000,180],[120000,60],[90000,180]]:[[100000,50],[150000,150],[60000,120]]
  const density=data.map(([pop,area])=>pop/area)
  const rank=a=>a.indexOf(Math.max(...a))
  return pack(data,[
   pick('인구 밀도가 가장 높은 지역을 지도에서 고르세요.',['A','B','C'],rank(density),'지역별 인구를 면적으로 나누고 범례와 대조해요.'),
   pick('총인구가 가장 많은 지역은 어디인가요?',['A','B','C'],rank(data.map(r=>r[0])),'표에서 인구 열을 비교해요. 인구 밀도가 높은 곳과 다를 수 있어요.'),
   number('C지역의 인구 밀도를 구하세요.',density[2],'명/km²',data[2][0]+'명 ÷ '+data[2][1]+' km²예요.'),
   number('인구 밀도가 가장 높은 지역은 가장 낮은 지역의 몇 배인가요?',Math.max(...density)/Math.min(...density),'배','가장 높은 값 2,000을 가장 낮은 값 500으로 나눠요.'),
   open('C지역의 인구 밀도가 낮은 이유를 조사하려면 어떤 자료가 더 필요할까요?','교통망·지형·산업 분포 등 가설과 연결된 자료를 제안했나요? 이 지도만으로 원인을 확정할 수 없어요.')])
 }
 return pack(['1875년 · 운요호 사건이 일어났어요.','1876년 · 조선과 일본이 강화도 조약을 체결했어요.','조약은 일본의 해안 측량과 일본인에 대한 영사 재판권을 인정했어요.','이후 부산·원산·인천이 차례로 개항했어요.'],[
  pick('조약 체결에 앞서 일어난 사건은 무엇인가요?',['갑신정변','운요호 사건','갑오개혁'],1,'연표에서 조약보다 앞선 1875년을 확인해요.'),
  number('강화도 조약이 체결된 연도를 적으세요.',1876,'년','두 번째 항목에서 1876년을 확인할 수 있어요.'),
  pick('불평등한 조약이라는 해석의 직접적인 근거를 고르세요.',['일본인에 대한 영사 재판권 인정','항구 이름의 개수'],0,'조선이 자국에서 일본인에 대한 재판권을 온전히 행사하지 못했어요.'),
  pick('자료에서 언급한 세 항구에 포함되지 않은 곳은 어디인가요?',['원산','인천','목포'],2,'자료에는 부산·원산·인천이 나와요.'),
  open('운요호 사건과 조약의 관계를 한 문장으로 설명하세요.','일본이 사건을 구실로 조약 체결을 요구한 점을 담았나요? 단순한 시간 순서와 원인을 구분해요.')])
}
function matchQuantity(q,raw){
 const m=raw.trim().replace(/\s+(?=[a-z명년배%])/g,'').replace('km²','km2').match(/^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(.*)$/)
 if(!m)return null
 const n=Number(m[1].replaceAll(',','')),u=m[2]||q.unit
 if(!Number.isFinite(n))return null
 if(u===q.unit.replace('²','2')||u===q.unit)return Math.abs(n-Number(q.key))<1e-8
 if(q.unit==='m/s'&&u==='km/h')return Math.abs(n/3.6-q.key)<1e-8
 return null
}
