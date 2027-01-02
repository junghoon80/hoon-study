export const subjects=['국어','영어','수학','과학','통합사회','한국사']
export const skills=[
 ['주장 파악','근거 찾기','표본 해석'],['사람 · who','사물 · which','소유 · whose'],
 ['교점 개수','대칭축','최솟값'],['평균 속력','이동 거리','소요 시간'],
 ['인구 밀도','인구수','면적'],['사건 연도','사건 순서','연대 비교']
]
export const levels=['기초','응용','심화']
export const historyURL='https://contents.history.go.kr/front/ta/print.do?levelId=ta_h52_0040&whereStr='
const events=[
 [1860,'동학 창시'],[1866,'병인양요'],[1871,'신미양요'],[1876,'강화도 조약 체결'],
 [1882,'임오군란'],[1884,'갑신정변'],[1894,'갑오개혁'],[1895,'을미사변'],
 [1896,'아관 파천'],[1897,'대한 제국 성립'],[1898,'독립 협회의 의회 설립 운동'],
 [1904,'한일 의정서 체결'],[1905,'을사조약'],[1906,'대한 자강회 조직'],
 [1907,'국채 보상 운동'],[1910,'국권 피탈'],[1882,'조미 수호 통상 조약 체결'],[1894,'동학 농민 운동']
]
const topics='자전거 보관소 확충|급식 시간 연장|교실 환기 강화|운동장 야간 개방|방과 후 독서 모임 신설|텀블러 대여 확대|교내 분리수거함 증설|체육관 주말 개방|점심 음악회 개최|급식 잔반 줄이기|도서 구입비 확대|학교 숲 조성|동아리실 추가 배정|학생회 회의 공개|등굣길 안전 점검|지역 봉사 활동 확대|학교 신문 발행|교내 텃밭 조성'.split('|')
const clauses2=[
 ['The driver','stopped for us','waited'],['The phone','you found','is mine'],['The boy','dog barked','apologized'],
 ['The doctor','treated me','retired'],['The coat','I chose','fits well'],['The writer','novel sold out','smiled'],
 ['The dancer','won the prize','bowed'],['The chair','we ordered','arrived'],['The farmer','field flooded','needs help'],
 ['The student','called me','is early'],['The bag','she bought','is missing'],['The actor','name I forgot','is famous'],
 ['The guide','met us','is friendly'],['The book','he recommended','sold out'],['The manager','office is upstairs','is busy'],
 ['The child','saw the bird','laughed'],['The meal','we shared','was tasty'],['The woman','car broke down','is waiting']
]
const clauses3=[
 ['The painter','designed the poster','is here'],['The song','we heard','was beautiful'],['The student','brother studies abroad','is absent'],
 ['The athlete','broke the record','is young'],['The table','we moved','is heavy'],['The author','story won','was surprised'],
 ['The chef','cooked dinner','is my uncle'],['The jacket','I borrowed','is warm'],['The visitor','umbrella broke','is wet'],
 ['The volunteer','rescued us','arrived early'],['The house','they rented','is empty'],['The musician','concert we attended','is talented'],
 ['The guest','arrived first','sat down'],['The painting','I liked','was sold'],['The child','toy was missing','cried'],
 ['The reporter','wrote the article','left'],['The card','she sent','is on my desk'],['The director','film I saw','is here']
]
const clauses=[
 ['The nurse','helped me','works here'],['The camera','I bought','is light'],['The poet','books we read','is here'],
 ['The singer','opened the show','waved'],['The bike','I repaired','is red'],['The girl','cat ran away','found it'],
 ['The pilot','flew us home','smiled'],['The lamp','he fixed','is bright'],['The coach','team won','cheered'],
 ['The teacher','leads our club','is kind'],['The watch','she lost','was expensive'],['The man','son called','lives nearby'],
 ['The scientist','discovered the star','gave a talk'],['The movie','we watched','was funny'],['The student','desk is empty','is absent'],
 ['The baker','made the cake','is my aunt'],['The train','we missed','left at noon'],['The musician','guitar broke','borrowed mine']
]
const pilot=[
 ['연장을 희망한 학생 수를 명 단위로 답하세요.','56명','44명','80명의 응답자 중 56명이 연장을 희망했으므로, 연장을 희망한 학생 수는 56명입니다.'],
 ['관계대명사 who의 선행사인 명사구는 무엇인가요?','The artist','this wall','who painted this wall이 앞의 The artist를 수식해요.'],
 ['그래프와 x축은 서로 다른 몇 개의 점에서 만나나요?','1','2','y = (x − 3)²이므로 x = 3에서 한 점으로 만나요.'],
 ['평균 속력은 몇 m/s인가요?','5 m/s','6 m/s','이동 거리를 시간으로 나누면 60 ÷ 12 = 5 m/s예요.'],
 ['누리 지역의 인구 밀도는 얼마입니까? 단위는 명/km²입니다.','2,000명/km²','200명/km²','120,000명 ÷ 60 km² = 2,000명/km²예요.'],
 ['우리역사넷 연표에 제시된 두 사건 중 먼저 일어난 사건은 무엇입니까?','1876년 강화도 조약 체결','1884년 갑신정변','강화도 조약 체결이 갑신정변보다 먼저 발생했습니다.']
]
// Source records are independent of the model's editable draft.
const inputs=['방과 후 열람실 이용 시간을 늘리자는 주장이 있다. 설문 응답자 80명 중 56명이 연장을 희망했다.','The artist who painted this wall lives nearby.','y = x² − 6x + 9','물체가 12초 동안 총 60 m를 이동했다.','가상 지역 누리의 인구는 120000명, 면적은 60 km²이다.','우리역사넷 연표의 두 사건은 1876년 강화도 조약 체결, 1884년 갑신정변이다.']
const fields=([question,answer,alternative,reason])=>({question,answer,alternative,reason})
const term=x=>x===0?'':x<0?' − '+(-x):' + '+x
function build(s,l,i){
 const t=i%3,n=18*l+i
 if(s===0){
  const total=100+10*i+2*l,agree=total/2+8+l,other=topics[(i+1)%18]
  const claim=topics[i],group=['학생회 참가자','방과 후 교실 이용자','자발적으로 응답한 학생'][l]
  const evidence=group+' '+total+'명 중 '+agree+'명이 찬성했다.'
  const text='추진 안건 · '+claim+'. '+evidence+(l?' 다음 회의로 미룬 안건 · '+other+'.':'')+(l===2?' 전교생의 의견은 따로 조사하지 않았다.':'')
  const q=[
   [l===0?'이 글에서 추진하자는 핵심 안건은?':l===1?'다음 회의로 미룬 안건은?':'설문의 찬성 비율로 추진 여부를 논의할 수 있는 안건은?',l===1?other:claim,l===1?claim:other,l===1?'두 번째 안건은 논의가 연기됐어요.':'첫 문장의 안건에 대해 응답한 결과예요.'],
   [l===0?'찬성 수요를 직접 뒷받침하는 내용은?':l===1?'찬성 여부를 조사한 전체 인원은?':'찬성으로 집계되지 않은 응답자는 몇 명인가요?',[agree,total,total-agree][l]+'명',[total,agree,agree][l]+'명','전체 '+total+'명 중 찬성은 '+agree+'명이에요.'],
   [l===2?'이 조사만으로 확정할 수 없는 결론은?':'자료로 뒷받침할 수 있는 결론은?',l===2?'전교생의 과반수가 찬성했다.':group+' 중 찬성이 절반을 넘었다.',l===2?group+' 중 찬성이 절반을 넘었다.':'전교생의 과반수가 찬성했다.',agree+'명은 '+total+'명의 절반보다 많지만 전교생을 대표한다고 볼 수 없어요.']
  ][t]
  return [text,...q]
 }
 if(s===1){
  const [noun,clause,verb]=[clauses,clauses2,clauses3][l][i],key=['who','which','whose'][t],bad=['whose','who','which'][t]
  const full=noun+' '+key+' '+clause+' '+verb+'.'
  const note=['사람을 가리키는 주격 관계대명사예요.','사물을 가리키는 목적격 관계대명사예요.','뒤의 명사와 소유 관계를 나타내요.'][t]
  if(l===0)return [full,'관계사 '+key+'의 선행사를 포함하는 명사구는?',noun,clauses[(i+3)%18][0],key+'가 이끄는 절은 '+noun+'을 꾸며요.']
  if(l===1)return [full.replace(' '+key+' ',' ____ '),'두 보기 중 문법에 맞는 관계사는?',key,bad,note]
  return [noun+' '+verb+'.','원래 주어를 관계절로 꾸민 문장 중 문법에 맞는 것은?',full,full.replace(' '+key+' ',' '+bad+' '),note]
 }
 if(s===2){
  const h=2+i+l*3,a=l+1,b=-2*a*h,c=a*h*h+(t===0?[-1,0,1][Math.floor(i/3)%3]:2+n)
  const d=b*b-4*a*c,min=c-a*h*h
  const formula='y = '+(a===1?'':a)+'x²'+term(b)+'x'+term(c)
  const q=[
   ['x축과의 서로 다른 교점은 몇 개인가요?',d>0?2:d===0?1:0,d>0?1:2,'판별식 D = '+d+'이므로 부호로 교점 수를 정해요.'],
   ['대칭축 x = k에서 k는?',h,-h,'−b ÷ (2a) = '+h+'예요.'],
   ['실수 전체에서 최솟값은?',min,c,'x = '+h+'일 때 최솟값은 '+min+'이에요.']
  ][t]
  return [formula,...q]
 }
 if(s===3){
  const speed=3+i+l,time=6+2*i+l*3,dist=speed*time
  const unit=['m/s','m','초'][t]
  const value=[speed,dist,time][t]
  const stop=l===2?2:0
  const secs=time-stop
  const rate=l===1?(speed*3.6).toFixed(1)+' km/h':speed+' m/s'
  const q=[
   ['이동 거리 '+dist+' m · 움직인 시간 '+secs+'초'+(stop?' · 정지 2초':''),'정지 시간을 포함한 전체 평균 속력은?',dist+' ÷ '+time],
   ['전체 평균 속력 '+rate+' · 전체 시간 '+time+'초'+(stop?' (정지 시간 포함)':''),'총 이동 거리는?',speed+' × '+time],
   ['이동 거리 '+dist+' m · 전체 평균 속력 '+rate,'총 소요 시간은?',dist+' ÷ '+speed]
  ][t]
  if(t===0&&l===1)q[0]='이동 거리 '+dist+' m · 전체 시간 '+time*1000+' ms'
  return [q[0],q[1],value+' '+unit,(value+1+l)+' '+unit,(l===1?'시간과 속력의 단위를 초와 m/s로 맞춰요. ':'')+q[2]+' = '+value+' '+unit]
 }
 if(s===4){
  const area=20+2*i+l*5,density=120+10*n,pop=area*density
  const data=['인구 '+pop+'명 · 면적 '+area+' km²','인구 밀도 '+density+'명/km² · 면적 '+area+' km²','인구 '+pop+'명 · 인구 밀도 '+density+'명/km²'][t]
  const unit=['명/km²','명','km²'][t],v=[density,pop,area][t]
  const text='가상 지역 '+(n+1)+' · '+data+(l?' · 가구 수 '+Math.floor(pop/3):'')
  return [text,['인구 밀도는?','총인구는?','면적은?'][t],v+' '+unit,(v+10)+' '+unit,['인구 ÷ 면적','인구 밀도 × 면적','인구 ÷ 인구 밀도'][t]+' = '+v+' '+unit]
 }
 const index=(i+7*l)%18
 const [y,e]=events[index]
 let j=(index+2+l*3)%18
 while(events[j][0]===y)j=(j+1)%18
 const [z,f]=events[j]
 const evidence=e+' · '+y+'년 / '+f+' · '+z+'년'
 const [question,a,b]=[
  [e+'에 해당하는 연도는?',y+'년',z+'년'],
  ['두 사건 중 '+(l===1?'나중에':'먼저')+' 일어난 것은?',(y<z)!==(l===1)?e:f,(y<z)!==(l===1)?f:e],
  ['두 사건의 연도 차이는?',Math.abs(y-z)+'년',(Math.abs(y-z)+1)+'년']
 ][t]
 return [e+' / '+f,question,a,b,'연표에서 두 시점을 비교해요. '+evidence,evidence]
}
export function catalog(drafts){
 const rows=[]
 for(let s=0;s<6;s++){
  const add=(id,l,skill,group,material,parts,evidence=material)=>{
   const source=(s===5?'우리역사넷 · 근대 연표':'H:Study · '+['자체 지문','자체 영문','수식','운동 자료','가상 통계'][s])+' / '+id
   const ref={...fields(parts.map(String)),source}
   rows.push({id,s,l,skill,group,material,evidence,ref})
  }
  const prefix=['KO','EN','MA','SC','SO','HI'][s]
  add(prefix+'-AI',0,[1,0,0,0,0,1][s],-1,inputs[s],pilot[s])
  const d=drafts[s]
  if(d.subject!==subjects[s]||d.material!==inputs[s])throw Error('모델 입력 불일치')
  rows.at(-1).draft={...fields([d.question,d.answer,d.alternative,d.reason]),source:rows.at(-1).ref.source}
  for(let l=0;l<3;l++)for(let i=0;i<18;i++){
   const [m,q,a,b,r,e]=build(s,l,i)
   add(prefix+'-'+String(1+l*18+i).padStart(3,'0'),l,i%3,i,m,[q,a,b,r],e)
  }
 }
 return rows
}
