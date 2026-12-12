import {blank,plus,validate} from './core.mjs'
import {entryYear} from './planner.mjs'

const seoulDate=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Seoul'})
const schoolSubjects=['국어','수학','영어','과학','사회']

export function studyExample(asOf=seoulDate.format(new Date())){
  const date=offset=>plus(asOf,offset)
  const data=blank()
  data.profile={
    grade:'고1',level:'기본',targetType:'university',schoolId:'snu',schoolName:'서울대학교',
    major:'컴퓨터공학부',field:'공학',year:entryYear('고1','university',new Date(asOf+'T12:00:00+09:00'))
  }

  const schoolExam=(id,days,title,scores)=>({
    id,date:date(days),title,type:'학교 내신',unit:'점',max:100,
    rows:schoolSubjects.map((subject,i)=>({subject,score:scores[i]}))
  })
  const mathQuiz=(id,days,title,score,reason)=>({
    id,date:date(days),title,type:'학원 시험',unit:'문제',max:10,
    rows:[{subject:'수학',score,reason}]
  })
  data.exams=[
    schoolExam('example-school-1',-126,'지난 학기 지필평가',[83,74,85,82,87]),
    schoolExam('example-school-2',-53,'교내 1차 지필평가',[86,78,90,85,88]),
    mathQuiz('example-quiz-1',-12,'함수 단원 테스트 1회',6,'개념 혼동'),
    mathQuiz('example-quiz-2',-5,'함수 단원 테스트 2회',8,'부호 실수'),
    schoolExam('example-school-3',-2,'교내 2차 지필평가',[89,84,92,88,90])
  ]
  data.goals=[
    {id:'example-goal-checked',base:'example-quiz-1',result:'example-quiz-2',subject:'수학',due:date(-5),target:8,title:'함수 단원 테스트에서 8개 맞히기'},
    {id:'example-goal-next',base:'example-quiz-2',result:null,subject:'수학',due:date(5),target:9,title:'다음 함수 테스트에서 9개 맞히기'}
  ]

  const mathCourse={subject:'수학',name:'수학 함수반',book:'공통수학 함수 연습',total:120,time:'18:30'}
  const englishCourse={subject:'영어',name:'영어 독해반',book:'영어 구문 연습',total:96,time:'19:00'}
  data.lessons=[
    {...mathCourse,id:'example-lesson-math-1',date:date(-8),state:'이해했어요',topic:'함숫값과 대응 관계',page:34,homework:'35쪽 1~4번 풀기',done:true},
    {...englishCourse,id:'example-lesson-english-1',date:date(-3),state:'이해했어요',topic:'긴 문장에서 주어 찾기',page:28,homework:'29쪽에서 주어와 동사 표시하기',done:true},
    {...mathCourse,id:'example-lesson-math-2',date:date(-1),state:'복습 필요',topic:'합성함수의 계산 순서',page:42,homework:'43쪽 3~5번에서 먼저 계산할 함수 표시하기',done:false},
    {...mathCourse,id:'example-lesson-math-next',date:date(1),state:'예정',topic:'합성함수 문제 풀이',page:0,homework:'',done:false},
    {...englishCourse,id:'example-lesson-english-next',date:date(4),state:'예정',topic:'수식어가 긴 문장 읽기',page:0,homework:'',done:false}
  ]
  data.mistakes=[
    {id:'example-mistake-english',subject:'영어',date:date(-3),text:'The postcards on the desk (is / are) mine. 알맞은 동사는?',
      answer:'1. 주어가 무엇인지 찾아요. 책상 위에 있는 물건은 엽서들(postcards)이에요.\n2. on the desk는 엽서의 위치를 알려 줘요. 이 부분을 가리면 The postcards ___ mine이 남아요.\n3. postcards는 복수이므로 are가 맞아요.',
      source:'예시 풀이',photo:'',done:true},
    {id:'example-mistake-math',subject:'수학',date:asOf,text:'f(x) = 2x + 1, g(x) = x²일 때 (g ∘ f)(−2)는?',
      answer:'1. (g ∘ f)(−2)는 g(f(−2))예요. 안쪽 함수 f에 −2를 먼저 넣어요.\n2. f(−2) = 2 × (−2) + 1 = −3이에요.\n3. 이 값을 g에 넣으면 g(−3) = (−3)² = 9예요. 음수 전체를 제곱하므로 괄호를 꼭 붙여요.',
      source:'예시 풀이',photo:'',done:false}
  ]
  return validate(data)
}
