const seoulDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})

export const grades=['중1','중2','중3','고1','고2','고3']
export const levels=['기초','기본','심화']
export const fields=['미정','인문','사회','자연','공학','보건','예술']

function choice(value,options,label){
  if(!options.includes(value))throw Error(label+' 항목을 선택해 주세요.')
  return value
}
function profileText(value,limit,label){
  if(value==null)return ''
  if(typeof value!=='string'||value.trim().length>limit)throw Error(label+' 항목을 확인해 주세요.')
  return value.trim()
}
export function sanitizeProfile(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('학습 프로필을 확인해 주세요.')
  const year=typeof raw.year==='string'&&/^\d{4}$/.test(raw.year.trim())?Number(raw.year):raw.year
  if(!Number.isInteger(year)||year<2000||year>2100)throw Error('지원 학년도를 2000~2100 사이의 연도로 입력해 주세요.')
  const schoolId=profileText(raw.schoolId,80,'학교')
  const schoolName=profileText(raw.schoolName,100,'학교 이름')
  if(schoolId&&schoolId!=='undecided'&&!schoolName)throw Error('목표 학교 이름을 입력해 주세요.')
  return {
    grade:choice(raw.grade,grades,'학년'),level:choice(raw.level,levels,'현재 수준'),
    targetType:choice(raw.targetType,['high','university'],'목표 학교 종류'),
    schoolId,schoolName,major:profileText(raw.major,100,'학과'),field:choice(raw.field,fields,'관심 분야'),year
  }
}

const gradeScopes={
  중1:'이번 주 교과서에서 처음 배운 개념 하나를 골라요.',
  중2:'이번 단원과 연결되는 지난 학기 개념 하나를 함께 찾아요.',
  중3:'이번 학기 시험 범위에서 다음 단원의 바탕이 되는 개념 하나를 골라요.',
  고1:'이번 단원의 개념을 중학교에서 배운 예와 연결해 봐요.',
  고2:'학교에서 듣는 과목의 최근 단원에서 자주 쓰이는 개념 하나를 골라요.',
  고3:'최근 교내 시험이나 모의 문제에서 시간이 오래 걸린 유형 하나를 골라요.'
}
const levelPlans={
  기초:{count:3,frequency:'주 3회 · 회당 15분',first:'풀이 예시를 따라간 뒤 같은 유형을 스스로 풀어요.',practice:'교재에서 첫 단계만 바꾼 예제를 골라, 막힌 부분을 소리 내어 설명해요.',check:'힌트 없이 푼 문제에 표시하고 도움받은 첫 단계를 하나 짚어요.'},
  기본:{count:5,frequency:'주 3회 · 회당 25분',first:'해설을 덮고 두 유형을 섞어 푼 뒤 풀이 근거를 확인해요.',practice:'틀린 이유를 하나 고르고 비슷한 문제와 조건이 다른 문제를 번갈아 풀어요.',check:'다른 조건에서도 쓸 수 있는 풀이 기준 한 가지를 말해요.'},
  심화:{count:6,frequency:'주 4회 · 회당 30분',first:'제한 시간을 정하고 낯선 조건이 들어간 문제까지 풀어요.',practice:'같은 문제를 다른 방법으로 풀거나 조건 하나를 바꿔 답이 달라지는 이유를 검증해요.',check:'조건을 바꾼 문제 하나와 그 풀이를 원래 문제와 함께 남겨요.'}
}
const fieldPlans={
  미정:{subject:'국어',activity:'흥미가 다른 두 분야의 학과 소개를 읽고 더 알고 싶은 질문을 하나씩 골라요.',check:'두 질문 중 다음 주에 확인할 질문 하나를 골라요.'},
  인문:{subject:'국어',activity:'같은 주제를 다룬 두 글을 읽고, 두 글의 주장과 근거에 서로 다른 색으로 표시해요.',check:'같은 점과 다른 점을 하나씩 근거 문장과 연결해요.'},
  사회:{subject:'사회',activity:'사회 현상을 보여 주는 표나 그래프를 골라 제목, 기간, 단위를 먼저 짚고 변화가 큰 구간을 찾아요.',check:'자료에서 읽을 수 있는 결론과 더 필요한 자료를 한 가지씩 말해요.'},
  자연:{subject:'과학',activity:'교과서 실험에서 바꾸는 조건과 측정값을 찾고, 조건을 한 가지만 바꿨을 때의 결과를 예상해요.',check:'예상한 결과와 교재의 관찰 결과를 표 한 줄로 비교해요.'},
  공학:{subject:'수학',activity:'같은 문제를 해결하는 두 가지 방법을 골라 필요한 시간이나 재료를 표로 비교해요.',check:'조건 하나를 바꿔 어느 방법이 유리해지는지 계산해요.'},
  보건:{subject:'과학',activity:'교과서의 인체 또는 환경 자료에서 관찰한 사실과 가능한 설명을 구분해요.',check:'그래프의 축과 단위를 짚고, 자료가 뒷받침하는 설명을 한 문장으로 말해요.'},
  예술:{subject:'미술',activity:'관심 있는 작품 두 개를 골라 리듬, 색, 구도 중 하나의 표현 방식을 비교해요.',check:'한 요소를 바꾼 짧은 변형을 만들고 달라진 느낌을 설명해요.'}
}
const majorExamples=[
  {names:/컴퓨터|소프트웨어|인공지능|정보보호/,field:'공학',activity:'같은 단어를 목록에서 찾는 두 절차를 적고, 단어가 8개일 때 각각 몇 번 확인하는지 세어 봐요.',check:'목록의 순서를 바꾼 뒤 두 절차의 확인 횟수를 다시 비교해요.'},
  {names:/경영|경제|회계/,field:'사회',activity:'같은 예산으로 준비하는 학급 행사 두 가지의 고정 비용과 인원당 비용을 표로 만들어요.',check:'인원수를 바꿔 총비용이 달라지는 이유를 설명해요.'},
  {names:/간호|약학|의예|보건/,field:'보건'},
  {names:/디자인|미술|음악|무용|연극/,field:'예술'},
  {names:/생명과학|물리학|화학과|수학과/,field:'자연'},
  {names:/공학|건축/,field:'공학'},
  {names:/사회|정치|정책/,field:'사회'},
  {names:/문학|사학|철학|언어/,field:'인문'}
]
function fieldProject(profile){
  const major=profile.major==='미정'?'':profile.major
  const example=major?majorExamples.find(item=>item.names.test(major)):null
  const field=profile.field==='미정'&&example?example.field:profile.field
  const plan=fieldPlans[field]
  const specific=example?.field===field&&example.activity?example:plan
  const prompt=major?'관심 학과 「'+major+'」의 주제로 연습해요. ':''
  return {subject:plan.subject,activity:prompt+specific.activity,check:specific.check}
}

// Compare scores within one exam. Records from different exams may have different scales or difficulty.
function recentRecords(rows,asOf){
  return (rows??[]).slice().reverse().filter(row=>row.date<=asOf).sort((a,b)=>b.date.localeCompare(a.date))
}
function learningEvidence(data,asOf,defaultSubject){
  const exam=recentRecords(data.exams,asOf)[0]
  const mistakes=recentRecords(data.mistakes,asOf)
  const lessons=recentRecords(data.lessons,asOf).filter(item=>item.state==='복습 필요'||item.state==='이해했어요')
  const due=mistakes.find(item=>!item.done)
  const review=lessons.find(item=>item.state==='복습 필요')
  const lowest=exam?.rows.reduce((best,row)=>row.score<best.score||row.score===best.score&&row.subject===defaultSubject?row:best)
  const signals=[]
  if(due)signals.push({subject:due.subject,date:due.date,reason:due.date+'에 남긴 '+due.subject+' 오답이 복습 전이에요.'})
  if(review)signals.push({subject:review.subject,date:review.date,reason:review.date+' '+review.subject+' 수업을 ‘복습 필요’로 표시했어요.'})
  if(lowest&&lowest.score<exam.max){
    const hasHigher=exam.rows.some(row=>row.score>lowest.score)
    const reason=exam.date+' 「'+exam.title+'」에서 '+lowest.subject+' 기록은 '+lowest.score+'/'+exam.max+(exam.unit==='점'?'점':'문제')+'예요.'
    signals.push({subject:lowest.subject,date:exam.date,reason:reason+(hasHigher?' 이 시험에서 점수가 가장 낮았던 과목부터 복습해요.':' 같은 범위를 다시 풀어 봐요.')})
  }
  signals.sort((a,b)=>b.date.localeCompare(a.date))
  let signal=signals[0]
  if(!signal){
    const latest=[lessons[0],mistakes[0],exam&&lowest?{date:exam.date,subject:lowest.subject}:null]
      .filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date))[0]
    if(latest)signal={subject:latest.subject,reason:latest.date+'에 학습한 '+latest.subject+' 내용을 다시 풀어 기억을 확인해요.'}
  }
  const subject=signal?.subject??defaultSubject
  const lesson=lessons.find(item=>item.subject===subject)
  const mistake=mistakes.find(item=>item.subject===subject&&!item.done)
  const examRow=exam?.rows.find(row=>row.subject===subject)
  const evidence=[]
  if(examRow)evidence.push(exam.date+' · '+exam.title+' · '+subject+' '+examRow.score+'/'+exam.max+exam.unit)
  if(mistake)evidence.push(mistake.date+' · '+subject+' 오답 · 복습 전')
  else if(mistakes[0]?.subject===subject&&mistakes[0].done)evidence.push(mistakes[0].date+' · '+subject+' 오답 · 복습 완료')
  if(lesson)evidence.push([lesson.date,lesson.name,lesson.topic,lesson.page?lesson.page+'쪽':'',lesson.state].filter(Boolean).join(' · '))
  return {subject,lesson,mistake,reason:signal?.reason,evidence}
}

function schoolReview(profile,asOf){
  const named=profile.schoolName&&profile.schoolName!=='미정'
  const school=named?profile.schoolName:profile.targetType==='high'?'관심 고등학교':'관심 대학'
  const next=profile.targetType==='high'?'학교 교육과정에서 관심 있는 수업 하나를 찾아요.':'학과 소개에서 관심 있는 전공 수업 하나를 찾아요.'
  const gap=profile.year-Number(asOf.slice(0,4))
  if(gap>1)return school+' '+next
  if(gap<0)return school+'의 '+profile.year+'학년도 자료에서 다음에 다시 확인할 항목을 하나 표시해요.'
  const item=profile.targetType==='high'?'지원 자격과 접수 일정':'관심 학과를 모집하는 전형과 접수 일정'
  return school+'의 '+profile.year+'학년도 요강에서 '+item+'을 확인해요. 해당 학년도 요강이 아직 없으면 다시 확인할 날짜를 정해요.'
}

export function recommend(rawProfile,studyData={},asOf=seoulDate.format(new Date())){
  const profile=sanitizeProfile(rawProfile)
  const plan=levelPlans[profile.level]
  const project=fieldProject(profile)
  const {subject,lesson,mistake,reason,evidence}=learningEvidence(studyData,asOf,project.subject)
  const topic=lesson?.topic||lesson?.book
  const scope=(topic?'최근 '+subject+' 수업에서 배운 「'+topic+'」 범위로 시작해요. ':'')+gradeScopes[profile.grade]
  const review=mistake?'오답 노트에서 '+mistake.date+'에 남긴 '+subject+' 문제를 풀이를 가린 채 다시 풀어요.':'첫 주에 오래 걸렸거나 틀린 문제 하나를 다시 풀어요.'
  const goal='4주 동안 '+subject+' 한 단원을 연습하고, 첫 주와 같은 유형 '+plan.count+'개로 변화를 확인해요.'
  const weeks=[
    {week:1,title:subject+' 출발점 확인',activity:scope+' '+plan.first,frequency:plan.frequency,
      check:'같은 단원의 문제 '+plan.count+'개를 골라 정답 수와 걸린 시간을 남겨요.'},
    {week:2,title:subject+' 다시 풀기',activity:review+' '+plan.practice,frequency:plan.frequency,check:plan.check},
    {week:3,title:profile.targetType==='high'?'관심 분야를 수업에 연결하기':'전공 주제로 적용하기',activity:project.activity,frequency:'주 2회 · 첫 회에는 자료 찾기, 다음 회에는 적용하기',check:project.check},
    {week:4,title:'다시 풀고 다음 범위 정하기',activity:'첫 주와 같은 단원, 같은 문항 수로 새 문제를 풀어요. '+schoolReview(profile,asOf),frequency:'주 2회 · 풀기 1회, 결과 확인 1회',
      check:'첫 주 정답 수·시간과 비교해 다음에 연습할 유형 하나를 골라요.'}
  ]
  const firstReason=profile.field==='미정'&&(!profile.major||profile.major==='미정')
    ?'첫 기록을 만들기 위해 읽기 활동부터 시작해요.':'관심 분야에 맞춘 첫 연습 과목은 '+subject+'입니다.'
  return {focus:subject,reason:reason||firstReason,goal,evidence,weeks}
}
