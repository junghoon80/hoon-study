export function revise(model,map){
 const changes={
 B2:['작업 대기열','HP 학습 서버와 시험지 분석 작업의 상태를 구분해요.','B3 B5 B1'],
 B5:['시험지 분석 설정','HP에서 분석 작업만 일시 중지하거나 다시 시작할 수 있어요.','B2 P6'],
 B6:['백업과 복원','HP 외부의 암호화 사본으로 별도 공간에서 복원하는 예시예요.','P6 P1'],
 M2:['교재와 자료 상세','원본 위에 필기해요. 지우개는 필기만 지워요.','Q1 L1 M1'],
 E6:['시험 결과','답안을 확인하고 틀린 문제를 다시 풀어요.','E4 Q2 Q6'],
 L6:['강의 정리','실제 시청률을 확인하고 확인 문제를 풀어요.','Q2'],

 S1:['오늘의 학습','오늘 일정에서 공부를 시작하고 풀던 문제와 오늘 기록을 확인해요.','S3 L2 Q2 Q1 Q3 R1 L1 E1 E3 R6'],
 S3:['일정','할 일을 추가하고 지난 일정을 다시 잡아요.','S4 S5 R1 L2 Q1'],
 S6:['학습 알림','추천 일정과 시험지 분석 상태를 확인해요.','S3 E3'],
 Q1:['문제집','과목과 난이도, 문제 수를 정하거나 풀던 문제집을 열어요.','Q2 Q3 Q5'],
 Q2:['문제 풀기','답을 쭉 적고 푼 문제만 한 번에 채점해요.','Q5 Q3 Q4'],
 Q3:['AI 선생님','문제를 골라 힌트나 해설을 보고 비슷한 유형을 연습해요.','Q2 Q6 Q1'],
 Q4:['답안 모아보기','원할 때만 답을 모아 보고 채점해요.','Q2 Q5'],
 Q5:['채점 결과','미응답과 오답을 구분해요.','Q6 Q2 Q1'],
 Q6:['오답 노트','해설을 읽고 손글씨로 이유를 기록해요.','Q3 Q2 R1 Q5'],
 R1:['오답 복습','모든 문제집에서 틀린 문제만 모아요.','R2 R3 Q1 E6'],
 R2:['오답 해설','틀린 이유를 적고 같은 유형에 도전해요.','Q3 Q2 R1 Q5'],
 R3:['복습 일정','일정에 복습할 시간을 추가해요.','S3'],
 R6:['내 학습 진도','시청한 구간과 푼 문제, 복습 완료 수를 확인해요.','Q2 Q5 E6'],
 P1:['부모 홈','오늘 일정과 학습 기록을 살피고 누적 진도와 비교해요.','P2 P3 B1 B4 P5'],
 P2:['주간 학습 현황','주별로 강의와 문제, 복습 결과와 미완료 일정을 확인해요.','P5 P3'],
 P3:['시험 결과','학생이 확인한 결과와 임시 점수를 구분해요.','B1 P5 P2'],
 P5:['일정','직접 입력하거나 AI 추천을 불러와 저장해요.','P1'],
 B1:['시험지 관리','등록부터 자동 분석까지 확인해요.','B2 B3 B4 P3'],
 B4:['시험지 등록','이미 푼 시험지를 등록하거나 강의 링크를 공유해요.','B1'],
 E5:['시험 답안 수정','불분명한 답을 학생이 직접 확인해요.','E4 M4'],
 L5:['강의 북마크','저장한 시간을 누르면 그 위치에서 강의를 이어 봐요.','L2 L3 L4'],
 L2:['영상 강의','영상이 넓게 열려요. 오른쪽 위에서 필기장을 열고 같은 자리에서 접어요.','L4 L5 L6']
 }
 for(const [id,[name,intro,to]] of Object.entries(changes)){
  map=map.replaceAll('>'+model[id].name+'<','>'+name+'<')
  Object.assign(model[id],{extra:[],name,intro,note:intro,items:intro,kind:'페이지',out:to.split(' ').map(n=>[n,'']),menu:[]})
 }
 for(const c of Object.values(model))for(const [j,[n,v]] of c.out.entries())if(changes[n])c.out[j][1]=model[n].name
 model.P2.route='/parent/week'
 model.P5.route='/parent/calendar'
 model.Q3.route='/tutor'
 model.B4.route='/parent/exams/new'
 for(const c of Object.values(model)){
  for(const k of ['items','note','intro'])c[k]=c[k].replaceAll('판독','읽기')
 }
 map=map.replace('Q3   ·   패널','Q3   ·   페이지').replace('Q4   ·   대화상자','Q4   ·   선택')
 .replace('L2 영상 또는 Q2 풀이 → L4 필기 → 열었던 곳','Q2 → Q5 일괄 채점 → Q6 해설 → Q3 과외')
 .replace('E4 시험 또는 Q4 답안 → E5 정정 → 같은 문항','Q3 → Q2 유사 문제 · Q4 답안 검토는 선택')
 .replace('부모와 학생 사이에는 정보만 전달돼요','가족이 일정과 시험 기록을 공유해요')
 .replace('폰     하단 설정','폰     가족 설정')
 .replace('E2 전송  ⇢  자동 분석  ⇢  B1 현황 조회','E2 또는 B4  ⇢  자동 분석  ⇢  B1')
 .replace('<g data-from="Q2" data-to="Q4">','<g data-from="Q2" data-to="Q5"><path d="M1160 1333 V1357 H1083 V1505 H1160 V1529" fill="none" stroke="#166B57" stroke-width="4"/><path d="M1160 1529 l7 -12 h-14 Z" fill="#166B57"/></g><g data-from="Q2" data-to="Q4" stroke-dasharray="4 4">')
 return map.replace(/P5 제안[^<]*/g,'P5 부모  ⇄  일정  ⇄  S3 학생')
}
