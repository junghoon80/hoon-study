import test from 'node:test'
import assert from 'node:assert/strict'
import {blank} from '../../student/core.mjs'
import {grades,levels,fields,sanitizeProfile,recommend} from '../../student/curriculum.mjs'

const base={grade:'중3',level:'기본',targetType:'university',schoolId:'custom',schoolName:'목표 대학',major:'컴퓨터공학과',field:'공학',year:2029}
const asOf='2026-12-12'
const plan=(profile={},data=blank())=>recommend({...base,...profile},data,asOf)

test('학년·수준·진로·지원학년도를 검증하고 직접 입력과 미정 목표를 허용한다',()=>{
  assert.deepEqual(sanitizeProfile({...base,year:' 2029 ',schoolName:'  목표 대학  '}),base)
  for(const [key,invalid] of Object.entries({grade:'초1',level:'상',field:'etc',targetType:'직업',schoolName:'',major:[],schoolId:'X'.repeat(81)})){
    assert.throws(()=>sanitizeProfile({...base,[key]:invalid}),key)
  }
  for(const year of [null,'',1999,2101,'2026학년','2e3',2026.5]){
    assert.throws(()=>sanitizeProfile({...base,year}),String(year))
  }
  assert.equal(sanitizeProfile({...base,schoolId:'undecided',schoolName:'미정',major:''}).major,'')
})

test('학생 수준별로 출발 문제·연습 방식·완료 기준과 학습량이 바뀐다',()=>{
  const variants=levels.map(level=>plan({level}))
  for(const index of [0,1]){
    assert.equal(new Set(variants.map(p=>p.weeks[index].activity)).size,3)
    assert.equal(new Set(variants.map(p=>p.weeks[index].check)).size,3)
  }
  assert.deepEqual(variants.map(p=>p.weeks[0].frequency),['주 3회 · 회당 15분','주 3회 · 회당 25분','주 4회 · 회당 30분'])
  for(const variant of variants){
    assert.equal(variant.focus,'수학')
    assert.equal(variant.weeks.length,4)
    assert.deepEqual(variant.evidence,[])
    for(const [index,week] of variant.weeks.entries()){
      assert.equal(week.week,index+1)
      for(const key of ['title','activity','frequency','check'])assert.ok(week[key],key)
    }
  }
})
test('학년별 첫 단원 선택법, 관심 분야·학과별 적용 문제와 학교 구분별 활동이 다르다',()=>{
  const activities=grades.map(grade=>plan({grade}).weeks[0].activity)
  assert.equal(new Set(activities).size,grades.length)
  const projects=fields.map(field=>plan({field,major:''}).weeks[2].activity)
  assert.equal(new Set(projects).size,fields.length)
  assert.equal(plan({field:'미정',major:'간호학과'}).focus,'과학')
  assert.equal(plan({field:'미정',major:'경영학과'}).focus,'사회')
  assert.match(plan().weeks[2].activity,/목록에서 찾는/)
  assert.notEqual(plan({major:'기계공학과'}).weeks[2].activity,plan().weeks[2].activity)
  assert.match(plan({targetType:'high',schoolName:'목표 고등학교',major:''}).weeks[3].activity,/학교 교육과정/)
  assert.match(plan({year:2027}).weeks[3].activity,/2027학년도.*전형.*접수 일정/)
  assert.match(plan({year:2025}).weeks[3].activity,/2025학년도 자료에서 다음에 다시 확인/)
})
test('시험은 가장 최근 시험 안에서 비교하고 정답 수·0점과 미래 날짜를 구분한다',()=>{
  const exam=(date,max,unit,rows)=>({date,max,unit,title:'단원평가',rows:rows.map(([subject,score])=>({subject,score}))})
  const data={...blank(),exams:[
    exam('2026-12-10',10,'문제',[['국어',3],['영어',0]]),
    exam('2026-10-01',100,'점',[['수학',0]]),
    exam('2027-01-01',100,'점',[['과학',1]])]}
  const p=plan({},data)
  assert.equal(p.focus,'영어')
  assert.match(p.reason,/0\/10문제/)
  assert.doesNotMatch(p.reason,/수학|과학/)
  assert.match(p.evidence[0],/2026-12-10/)
})
test('수업 복습, 오답, 성적 중 최근 복습 단서로 고르고 같은 과목의 실제 진도를 연습에 쓴다',()=>{
  const data=blank()
  data.exams.push({date:'2026-12-07',title:'학원 테스트',rows:[{subject:'수학',score:45},{subject:'영어',score:80}],unit:'점',max:100})
  data.mistakes.push({date:'2026-12-09',subject:'영어',done:false})
  data.lessons.push({date:'2026-12-08',name:'영어 수업',subject:'영어',state:'복습 필요',topic:'관계대명사',page:32},
    {date:'2026-12-10',name:'과학 수업',subject:'과학',state:'예정'},
    {date:'2026-12-11',name:'국어 수업',subject:'국어',state:'결석'})
  let p=plan({},data)
  assert.equal(p.focus,'영어')
  assert.match(p.weeks[0].activity,/관계대명사/)
  assert.match(p.weeks[1].activity,/2026-12-09/)
  assert.match(p.evidence.join(' '),/32쪽/)
  assert.equal(p.evidence.length,3)
  data.mistakes[0].done=true
  p=plan({},data)
  assert.equal(p.focus,'영어')
  assert.match(p.reason,/복습 필요/)
  assert.doesNotMatch(p.evidence.join(' '),/복습 전/)
  data.lessons[0].state='이해했어요'
  assert.equal(plan({},data).focus,'수학')
})
test('만점이나 완료한 오답만 있으면 약점으로 단정하지 않고 최근 과목으로 점검한다',()=>{
  let p=plan({},{...blank(),exams:[{date:'2026-11-09',title:'학원 단원평가',max:10,unit:'문제',rows:[{subject:'과학',score:10}]}]})
  assert.equal(p.focus,'과학')
  assert.doesNotMatch(p.reason,/가장 낮|복습 전/)
  p=plan({},{...blank(),mistakes:[{date:'2026-12-08',subject:'사회',done:true}]})
  assert.equal(p.focus,'사회')
  assert.match(p.evidence[0],/복습 완료/)
})
