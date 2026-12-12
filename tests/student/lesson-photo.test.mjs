import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lessonSuggestions} from '../../student/core.mjs'

test('숙제와 예습의 쪽수는 진도로 지정하지 않는다',()=>{
  for(const s of ['숙제: p. 31~35','과제 80쪽','예습: 13쪽까지','다음 시간까지 50~55쪽']){
    const result=lessonSuggestions(s)
    assert.deepEqual(result.page,[],s);assert.equal(result.homework.length,1,s)
  }
  assert.deepEqual(lessonSuggestions('숙제 없음').homework,[])
})
test('범위의 마지막 쪽과 전체 쪽수 구분, 겹치는 진도 후보 보관',()=>{
  const r=lessonSuggestions('진도: p. 32 – p. 42 (총 180쪽)\n교재 진도 42쪽\n진도: 47쪽')
  assert.deepEqual(r.page,['42','47']);assert.deepEqual(r.total,['180'])
  for(const s of ['진도: 12/12','STEP 3','진도: 65~32쪽','진도: 10001쪽','수업 17:30','문제 번호 49']){
    assert.deepEqual(lessonSuggestions(s).page,[],s)
  }
})
test('표제·값이 별도 줄이나 탭으로 들어온 경우와 개인정보 줄',()=>{
  const r=lessonSuggestions('교재：\n개념수학\n단원:\t이차함수 | 숙제: 46쪽 3번\n진도: 20~35쪽 전체: 180쪽\n성명: 가상학생')
  assert.deepEqual([r.book,r.topic,r.homework,r.page,r.total],[['개념수학'],['이차함수'],['46쪽 3번'],['35'],['180']])
  assert.deepEqual(r.lines,[])
  assert.deepEqual(lessonSuggestions('숙제:\n학번: 2001').homework,[])
})
test('단원에 적힌 지수와 번호를 그대로 남긴다',()=>{
  assert.deepEqual(lessonSuggestions('단원: y=x²의 그래프').topic,['y=x²의 그래프'])
})
