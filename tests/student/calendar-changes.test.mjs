import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readCalendar,exportCalendar,planSchedule} from '../../student/calendar.mjs'

const event=(...lines)=>['BEGIN:VEVENT',...lines,'END:VEVENT'].join('\r\n')
const calendar=(...events)=>['BEGIN:VCALENDAR',...events,'END:VCALENDAR'].join('\r\n')
const read=(...entries)=>readCalendar(calendar(...entries),'2026-12-01','2026-12-31')
const uid='UID:math@sample'
const master=event(uid,'SUMMARY:수학','DTSTART;TZID=Asia/Seoul:20261201T180000','RRULE:FREQ=WEEKLY;COUNT=3')
const move=event(uid,'SUMMARY:수학 보강','RECURRENCE-ID:20261208T090000Z','DTSTART:20261209T193000')
const cancel=event(uid,'RECURRENCE-ID:20261215T180000','STATUS:CANCELLED')
const describe=rows=>rows.map(r=>[r.date,r.time,r.name])
test('보강과 휴강이 본 일정보다 먼저 와도 동일한 회차를 가리킨다',()=>{
 for(const entries of [[master,move,cancel],[move,cancel,master]]){
   const {events,cancelled}=read(...entries)
   assert.deepEqual(describe(events),[['2026-12-01','18:00','수학'],['2026-12-09','19:30','수학 보강']])
   assert.equal(events[1].external,'math@sample@2026-12-08T18:00')
   assert.deepEqual(cancelled,['math@sample@2026-12-15T18:00'])
 }
})
test('변경 회차가 여러 버전이면 최신 SEQUENCE를 반영',()=>{
 const later=event(uid,'SEQUENCE:2','RECURRENCE-ID:20261208T180000','DTSTART:20261211T200000')
 const {events}=read(later,move,master)
 assert.ok(events.find(l=>l.date==='2026-12-11'&&l.name==='수학'))
 assert.ok(!events.find(l=>l.date==='2026-12-09'))
})
test('종일 목표, 잘못된 날짜, 알 수 없는 시간대와 범위 변경 안내',()=>{
 const {events,unhandled}=read(event('SUMMARY:종일 목표','DTSTART;VALUE=DATE:20261210'),
    event('SUMMARY:날짜 오류','DTSTART:20260230T150000'),event('SUMMARY:외국 수업','DTSTART;TZID=Europe/Berlin:20261204T170000'),
    master,event(uid,'RECURRENCE-ID;RANGE=THISANDFUTURE:20261208T180000','DTSTART:20261209T193000'))
 assert.deepEqual(events,[]);assert.equal(unhandled.length,4)
})
test('UTC 주간 요일을 원래 시간대에서 반복한 뒤 서울 시각으로 변환',()=>{
 const {events}=read(event('SUMMARY:영어','DTSTART:20261201T210000Z','RRULE:FREQ=WEEKLY;COUNT=2;BYDAY=TU'))
 assert.deepEqual(describe(events),[['2026-12-02','06:00','영어'],['2026-12-09','06:00','영어']])
})
test('종료 시각, 정확한 제외 시각과 종속 알림 구별',()=>{
 const {events}=read(event('SUMMARY:수학','DTSTART:20261201T180000','RRULE:FREQ=DAILY;UNTIL=20261203T080000Z',
   'EXDATE:20261202T170000','BEGIN:VALARM','SUMMARY:알림','RRULE:FREQ=MONTHLY','END:VALARM'))
 assert.deepEqual(events.map(l=>l.date),['2026-12-01','2026-12-02'])
})
test('가져온 정보로 일정 시각만 변경하고 기록한 진도와 숙제는 보관',()=>{
 const old=read(master).events;old[1].homework='3쪽 연습';old[2].topic='이미 기록한 단원'
 const {events,cancelled}=read(master,move,cancel)
 const {choices,review,duplicates}=planSchedule(old,events,cancelled)
 assert.equal(duplicates,1);assert.equal(choices.length,1)
 assert.equal(choices[0].record.id,old[1].id);assert.equal(choices[0].record.homework,'3쪽 연습')
 assert.match(review[0],/휴강/);assert.equal(old[1].date,'2026-12-08')
})
test('조회 구간 밖에 있던 회차가 구간 안으로 옮겨오면 표시',()=>{
 const {events}=read(event(uid,'SUMMARY:수학 보강','RECURRENCE-ID:20261130T180000','DTSTART:20261201T193000'))
 assert.deepEqual(describe(events),[['2026-12-01','19:30','수학 보강']])
})
test('개별 회차 고유 번호, 긴 한글 제목, 시간, 종일 목표 내보내기와 재수입',()=>{
 const lessons=read(master).events;lessons[0].name='고등 수학, 겨울; 보강 '.repeat(7)
 const goals=[{id:'g1',due:'2026-12-12',title:'목표 점검',result:null}]
 const text=exportCalendar({lessons,goals})
 assert.equal(new Set(text.match(/^UID:.+$/gm)).size,4)
 assert.ok(text.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
 const {events,unhandled}=readCalendar(text,'2026-12-01','2026-12-31')
 assert.deepEqual(describe(events),describe(lessons).map(([date,time,name])=>[date,time,name.trim()]))
 assert.equal(unhandled.length,1)
})

test('단일 수업 날짜 변경 및 변경 뒤 다시 가져오기',()=>{
 const single=d=>event(uid,'SUMMARY:수학 단기','DTSTART:'+d+'T180000')
 const old=read(single('20261201')).events,changed=read(single('20261203')).events
 old[0].book='원래 교재'
 const plan=planSchedule(old,changed)
 assert.equal(plan.choices[0].kind,'update')
 const updated=plan.choices[0].record
 assert.equal(updated.book,'원래 교재');assert.equal(updated.id,old[0].id)
 assert.equal(planSchedule([updated],changed).choices.length,0)
})
test('구버전 Hoon이 같은 UID로 내보낸 독립 회차도 전부 읽는다',()=>{
 const source=calendar('PRODID:-//Hoon//Study//KO',...['01','08','15'].map(d=>event(uid,'SUMMARY:수학','DTSTART:202612'+d+'T180000')))
 const {events}=readCalendar(source,'2026-12-01','2026-12-31')
 assert.deepEqual(events.map(e=>e.date),['2026-12-01','2026-12-08','2026-12-15'])
 assert.ok(events.every(e=>!e.singleUID))
})
