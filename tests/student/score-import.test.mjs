import {parseScores} from '../../student/core.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const pairs=text=>parseScores(text).results.map(x=>[x.subject,x.score])
test('원점수가 비면 오른쪽 평균이나 등급을 끌어오지 않는다',()=>{
 for(const separator of ['\t',',','|']){
  const src=['과목\t원점수\t과목평균','수학\t0\t62','국어\t\t62','영어\t91\t'].join('\n').replaceAll('\t',separator)
  assert.deepEqual(pairs(src),[['수학',0],['영어',91]])
 }
 assert.deepEqual(pairs('과목 원점수 과목평균\n영어 62\n국어 78 60'),[['국어',78]])
})
test('원점수 없는 표의 등급, 석차, 백분위, 평균, 표준점수와 학점은 제외',()=>{
 for(const other of ['등급','석차등급','백분위','표준점수','학점','과목평균','석차','성취도']){
  assert.deepEqual(pairs('과목\t'+other+'\n수학\t2\n영어\t1'),[],other)
 }
})
test('가로형 표에서 빈 과목 위치를 유지하고 앞뒤 등급 행을 무시',()=>{
 const result=parseScores('과목\t공통국어1\t공통수학1\t한국사1\n등급\t3\t4\t3\n원점수\t0\t\t83\n과목평균\t76\t65\t70')
 assert.deepEqual(result.results.map(x=>x.subject),['공통국어1','한국사1'])
 assert.deepEqual(result.results.map(x=>x.score),[0,83])
 assert.ok(result.warnings.some(s=>s.includes('공통수학1')))
})
test('세로형 다중 열과 과목 이름의 숫자·공백 보존',()=>{
 const header='교과\t과목명\t학점\t과목평균\t원점수\t석차등급\n'
 assert.deepEqual(pairs(header+'사회\t한국사1\t3\t60\t85.5\t3\n수학\t확률과 통계\t4\t\t93\t1'),[['한국사1',85.5],['확률과 통계',93]])
 assert.deepEqual(pairs('한국사1\t90\n확률과 통계\t88\n통합과학2\t96'),[['한국사1',90],['확률과 통계',88],['통합과학2',96]])
})
test('표 머리말 반복, 산식, 숫자 없는 칸과 메타데이터',()=>{
 const src='과목\t원점수\t과목평균\n한국사\t=SUM(A1:A3)\t89\n과목\t원점수\t과목평균\n영어\t결시\t81\n과학\t92\t73\n합계\t92\t73'
 assert.deepEqual(pairs(src),[['과학',92]])
 assert.deepEqual(pairs('학번\t2101\n학생번호\t019\n등급 2\n국어 91 72'),[])
})
test('엑셀 점수와 정답 수를 섞지 않는다',()=>{
 assert.equal(parseScores('국어 88\n수학 10문제 중 7개').mixed,true)
 assert.equal(parseScores('영어 8개/10문제\n수학 10문제 중 7개').mixed,false)
 assert.equal(parseScores('영어\t8/10').ambiguous,true)
})
test('학점과 원점수 열 순서가 바뀌어도 올바른 값을 읽는다',()=>{
 assert.deepEqual(pairs('원점수\t과목\t학점\n90\t영어\t4'),[['영어',90]])
 assert.deepEqual(pairs('과목\t학점\t원점수\t과목평균\n수학\t4\t80\t63.2'),[['수학',80]])
})
test('사진의 붙어 있는 과목, 연속 점수, 소수와 만점 유지',()=>{
 assert.deepEqual(pairs('수학91점 영어88점\n국어 77.5'),[['수학',91],['영어',88],['국어',77.5]])
 assert.deepEqual(pairs('과목 국어 수학\n점수 93 87'),[['국어',93],['수학',87]])
 assert.equal(parseScores('수학 5점/20점').results[0].max,20)
 assert.equal(parseScores('수학 5점/20점').unit,'점')
})

test('제목 없는 표의 빈 열과 구분 열이 있는 가로 표',()=>{
 assert.deepEqual(pairs('수학\t\t62'),[])
 assert.deepEqual(pairs('구분\t한국사1\t공통수학1\n등급\t3\t2\n원점수\t80\t88'),[['한국사1',80],['공통수학1',88]])
 assert.deepEqual(pairs('영역\t등급\n수학\t3'),[])
})
test('학원 시험 만점 열 보존, 만점 불일치나 누락은 제외',()=>{
 const src='과목\t원점수\t만점\n수학\t7\t10\n영어\t8\t10점\n국어\t3\t\n과학\t4/5\t10'
 const v=parseScores(src)
 assert.deepEqual(v.results,[{subject:'수학',score:7,max:10},{subject:'영어',score:8,max:10}])
 assert.equal(v.warnings.length,2)
})
