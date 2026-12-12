import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseScores,ocrLines,tutor,validate,blank,sequence,plus,today} from '../../student/core.mjs'
import {readCalendar,exportCalendar,lesson} from '../../student/calendar.mjs'
import {demo} from '../../student/ui.mjs'
const rows=t=>parseScores(t).results.map(r=>[r.subject,r.score,r.max??100])
test('가로형 성적표와 원점수 행',()=>assert.deepEqual(rows('과목 국어 수학 영어\n원점수 91 0 94.5\n등급 2 9 1'),[['국어',91,100],['수학',0,100],['영어',94.5,100]]))
test('원점수, 평균과 등급 혼동 금지',()=>{
 assert.deepEqual(rows('과목 원점수 과목평균 등급\n수학 83 68 2\n영어 92 72 1'),[['수학',83,100],['영어',92,100]])
 assert.deepEqual(rows('수학 등급 2\n국어 82 69\n학번 222\n과학 결시\n영어'),[])
})
test('학원 정답수와 점수 분리',()=>{
 assert.equal(parseScores('수학 10문제 중 8개').unit,'문제')
 assert.deepEqual(rows('수학 10문제 중 8개'),[['수학',8,10]])
 assert.deepEqual(rows('수학 8점/10점'),[['수학',8,10]])
 assert.equal(parseScores('수학 8/10').ambiguous,true)
})
test('분모가 없는 0점과 결시, 소수, 중복',()=>{
 assert.deepEqual(rows('수학 0\n영어 결시\n국어 98.45'),[['수학',0,100],['국어',98.45,100]])
 const db=demo();db.exams[1].rows.push({...db.exams[1].rows[0]});assert.throws(()=>validate(db))
})
test('사진 조각을 같은 높이끼리 한 줄로 정렬',()=>assert.deepEqual(rows(ocrLines([{text:'99',x:.45,y:.201,h:.02},{text:'수학',x:.1,y:.2,h:.02}])),[['수학',99,100]]))
test('방정식 줄바꿈·음수·분수 검산',()=>{
 assert.match(tutor('다음 방정식을 풀어라.\n2x + 3 = 11'),/x = 4/)
 assert.match(tutor('−3x + 2 = 9'),/x = -7\/3/)
 assert.equal(tutor('0x+3=9'),null)
 assert.equal(tutor('2x+3=10.5'),null)
 assert.equal(tutor('1.2x+3=9'),null)
})
test('꼭짓점 부호',()=>{
 assert.match(tutor('이차함수 y=(x-2)²+3의 꼭짓점을 구하시오'),/\(2, 3\)/)
 assert.equal(tutor('y=(x-2)^2+3x의 꼭짓점'),null)
})
test('목표, 만점, 단위, 날짜, 기준 검증',()=>{
 for(const fn of [d=>d.exams[0].rows[0].score=11,d=>d.exams[0].rows[0].score=.2,d=>d.goals[0].target=-1,d=>d.goals[0].result='sample4',d=>d.exams[0].date='2026-02-30',d=>d.exams[1].id='-"><script>',d=>d.exams[0].rows[0].subject='']) {
  const d=demo();fn(d);assert.throws(()=>validate(d))
 }
 const d=validate(demo());assert.equal(sequence(d,d.exams.at(-1),'수학').length,6);assert.deepEqual(validate(blank()),blank())
})
test('주간 반복과 제외일',()=>{
 const events=readCalendar('BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:수학\nDTSTART;TZID=Asia/Seoul:20261201T180000\nRRULE:FREQ=WEEKLY;COUNT=4;BYDAY=TU,TH\nEXDATE:20261203T180000\nEND:VEVENT\nEND:VCALENDAR','2026-12-01','2026-12-31').events
 assert.deepEqual(events.map(x=>x.date),['2026-12-01','2026-12-08','2026-12-10'])
})
test('캘린더 서울 시간 변환과 왕복',()=>{
 const events=readCalendar('BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:영어\nDTSTART:20261201T210000Z\nEND:VEVENT\nEND:VCALENDAR','2026-12-01','2026-12-31').events
 assert.equal(events[0].date,'2026-12-02');assert.equal(events[0].time,'06:00')
 const d=blank();d.lessons.push({...lesson(),name:'수학 기초',date:plus(today(),2)})
 assert.equal(readCalendar(exportCalendar(d)).events.length,1)
})
