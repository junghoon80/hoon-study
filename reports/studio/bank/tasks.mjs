export const tasks=[]
function add(subject,question,type,data){
 const id=subject+(tasks.filter(t=>t.subject===subject).length+1)
 tasks.push({id,subject,question,type,data})
}
for(const [total,yes] of [[80,56],[95,62],[120,78]])
 add('국어',`도서관 개방 연장에 대한 설문에서 응답자 ${total}명 중 ${yes}명이 찬성했다. 연장 주장의 근거인 찬성 인원은? 숫자와 명으로 답하세요.`,'count',{total,yes})
for(const [sentence,kind] of [['My sister, ___ teaches music, lives in Seoul.','person'],['This bicycle, ___ costs $300, is blue.','thing'],['The scientist ___ book won a prize works here.','possessive']])
 add('영어',`표준 문어 영어에서 빈칸에 맞는 관계대명사는? ${sentence} 보기에는 who, whom, whose, which, that 중 한 단어씩 쓰세요.`,'pronoun',{kind})
for(const [b,c] of [[6,9],[8,12],[4,7]])
 add('수학',`y = x² − ${b}x + ${c} 그래프와 x축의 서로 다른 교점 수는? 숫자만 쓰세요.`,'roots',{b,c})
for(const [d,t,u] of [['150 m','30 s','km/h'],['1.2 km','2 min','m/s'],['72 km','2 h','m/s']])
 add('과학',`물체가 ${t} 동안 총 ${d}를 이동했다. 평균 속력은? 보기는 모두 ${u} 단위로 쓰세요.`,'speed',{d,t,u})
for(const [metric,question,data] of [
 ['density','가상 A시 2025년 인구 15만 명, 면적 50 km²이다. 인구 밀도는? 명/km² 단위로 쓰세요.',{population:15,scale:10000,area:50}],
 ['growth','가상 B시 인구가 2024년 8만 명에서 2025년 10만 명으로 늘었다. 전년 대비 인구 증가율은? %로 쓰세요.',{before:8,after:10}],
 ['points','가상 C시 고령 인구 비율이 2024년 20%에서 2025년 25%로 올랐다. 상승 폭은 몇 %p인가? %p 단위로 쓰세요.',{before:20,after:25}]])
 add('통합사회',question,metric,data)
for(const [a,b] of [[1876,1884],[1876,1894],[1875,1876]])
 add('한국사',`연표에서 ${a}년 ${event(a)}부터 ${b}년 ${event(b)}까지 두 사건의 연도 차이는? 숫자와 년으로 쓰세요.`,'gap',{a,b})
function event(y){return ({1875:'운요호 사건',1876:'강화도 조약',1884:'갑신정변',1894:'갑오개혁'})[y]}
