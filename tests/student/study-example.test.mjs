import test from 'node:test'
import assert from 'node:assert/strict'
import {studyExample} from '../../student/study-example.mjs'
import {line,sequence,validate} from '../../student/core.mjs'
import {recommend} from '../../student/curriculum.mjs'
import {schools} from '../../student/admissions.mjs'

test('예시의 학교·학과와 목표가 실제 앱에서 연결된다',()=>{
  const data=studyExample('2026-12-12')
  assert.deepEqual(validate(data),data)
  const target=schools.find(s=>s.id===data.profile.schoolId)
  assert.ok(target.majors.some(m=>m.name===data.profile.major&&m.field===data.profile.field))
  assert.equal(data.profile.year,2029)
  const open=data.goals.find(g=>!g.result)
  const checked=data.goals.find(g=>g.result)
  const baseline=data.exams.find(e=>e.id===open.base)
  assert.equal(checked.result,open.base)
  assert.equal(line(baseline,'수학').score,checked.target)
  assert.equal(baseline.unit,'문제')
  assert.ok(open.target>checked.target&&open.target<=baseline.max)
  assert.deepEqual(sequence(data,baseline,'수학').map(e=>line(e,'수학').score),[6,8])
  const schoolExam=data.exams.at(-1)
  assert.equal(sequence(data,schoolExam).length,3)
  assert.equal(schoolExam.rows.reduce((sum,row)=>sum+row.score,0)/schoolExam.rows.length,88.6)
})

test('오늘의 미복습 오답, 지난 수업 진도와 내일 수업이 학습 계획에 이어진다',()=>{
  const today='2026-12-12',data=studyExample(today)
  const problem=data.mistakes.find(m=>!m.done)
  const review=data.lessons.find(l=>l.state==='복습 필요')
  const next=data.lessons.find(l=>l.state==='예정'&&l.name===review.name)
  assert.equal(problem.date,today)
  assert.equal(problem.subject,review.subject)
  assert.equal(review.date,'2026-12-11')
  assert.ok(review.homework&&!review.done)
  assert.equal(next.date,'2026-12-13')
  assert.equal(next.book,review.book)
  const plan=recommend(data.profile,data,today)
  assert.equal(plan.focus,problem.subject)
  assert.ok(plan.weeks[0].activity.includes(review.topic))
  assert.ok(plan.evidence.some(line=>line.includes('오답')))
  assert.equal(problem.answer.split('\n').length,3)
})

test('새로 연 예시는 날짜·학년 경계를 반영하고 다른 예시의 편집이 섞이지 않는다',()=>{
  const first=studyExample('2028-02-29')
  const second=studyExample('2028-03-01')
  assert.equal(first.profile.year,2030)
  assert.equal(second.profile.year,2031)
  assert.ok(first.lessons.some(l=>l.state==='예정'&&l.date==='2028-03-01'))
  const firstMistake=first.mistakes.find(m=>!m.done)
  firstMistake.done=true
  const again=studyExample('2028-02-29')
  assert.equal(again.mistakes.find(m=>m.id===firstMistake.id).done,false)
})
