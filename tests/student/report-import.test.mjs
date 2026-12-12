import * as core from '../../student/core.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
test('시험일·응시일·평가일에서 연월일을 읽고 출력일과 생년월일은 제외',()=>{
 for(const [label,date] of [['응시일','2024년 2월 29일'],['시험 날짜','２０２４．０２．２９．'],['평가 일자','2024/2/29 (목)'],['시험일','\n2024-02-29']]){
   const m=core.reportDetails(['생년월일 2008. 3. 28.','출력일 2026-12-12',label+' : '+date].join('\n'))
   assert.deepEqual(m.dates,['2024-02-29']);assert.equal(m.reviewDate,false)
 }
})
test('유효하지 않은 시험일과 두 시험일은 자동 확정하지 않는다',()=>{
 for(const input of ['시험일 2025.02.29','응시일 12월 3일','시험일 2026-10-00','시험일 2026-11-01 ~ 2026-11-03','시험일 2026.11.01\n시험일 2026.11.03']){
  assert.equal(core.reportDetails(input).reviewDate,true,input)
 }
 assert.equal(core.reportDetails('시험일 2026.11.01\n응시일 2026-11-01').reviewDate,false)
 assert.deepEqual(core.reportDetails('발행일 2026-11-03\n생년월일 2008-04-07').dates,[])
})
test('연락처나 식별번호가 붙은 줄에서 시험 제목만 가져온다',()=>{
 assert.equal(core.reportDetails('고1 2학기 기말고사 | 연락처 010-0000-0000\n학원 문의 안내').title,'고1 2학기 기말고사')
 assert.equal(core.reportDetails('시험명: 이차함수 단원평가 | 수험번호 318').title.includes('318'),false)
 assert.equal(core.reportDetails('문의: 다음 주 모의고사 안내\n수학 83').title,'')
})
test('시험 날짜와 인쇄·가족 정보가 과목이나 점수로 들어가지 않는다',()=>{
 const src='시험일 12/03\n발행일 12/09\n보호자\t23\n연락처\t14\n생일 5/12\n수학 78'
 assert.deepEqual(core.parseScores(src).results,[{subject:'수학',score:78}])
})
test('학생 이름과 점수만 있는 명단과 여러 학생의 혼합표는 저장 후보를 만들지 않는다',()=>{
 for(const src of ['이름\t원점수\n가상가\t80\n가상나\t90','학번\t과목\t원점수\n101\t수학\t88\n102\t영어\t92','과목\t성명\t원점수\n수학\t가상가\t88\n과목\t성명\t원점수\n영어\t가상나\t92']){
  const parsed=core.parseScores(src);assert.equal(parsed.roster,true);assert.deepEqual(parsed.results,[])
 }
 const personal=core.parseScores('과목\t학번\t원점수\n수학\t101\t0\n영어\t101\t79')
 assert.deepEqual(personal.results,[{subject:'수학',score:0},{subject:'영어',score:79}])
})


test('한 줄에 출력일·시험일이 함께 있어도 순서와 무관하게 시험일을 읽는다',()=>{
 for(const s of ['출력일 2026-12-10\t시험일 2026-11-28','시험일 2026-11-28 | 발급일 2026-12-10','생년월일 2008-03-28  응시일: 2026.11.28']){
    const m=core.reportDetails(s);assert.deepEqual(m.dates,['2026-11-28']);assert.equal(m.reviewDate,false)
 }
 assert.deepEqual(core.reportDetails('다음 시험일은 2026-11-28입니다').dates,[])
})
test('시험 기간은 날짜 후보를 보여 주고 과목 시험일을 직접 고르게 한다',()=>{
 const m=core.reportDetails('시험 기간: 2026.10.05 ~ 2026.10.07')
 assert.deepEqual(m.dates,['2026-10-05','2026-10-07']);assert.equal(m.reviewDate,true)
})


test('시험일 다음 줄의 정답 수는 보존하고 줄바꿈된 짧은 날짜만 제외한다',()=>{
 assert.deepEqual(core.parseScores('시험일 2026.11.28\n7/10').results,[{subject:'',score:7,max:10}])
 assert.deepEqual(core.parseScores('시험 날짜\n11/28\n7/10').results,[{subject:'',score:7,max:10}])
})
