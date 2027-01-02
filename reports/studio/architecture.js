// Coordinates are shared by the inline viewer and the printable design sheets.
function diagram(title,desc,nodes,edges,notes){
 const colors=['#244ba4','#136c60','#6745ab','#92450d']
 const box=([x,y,head,l1,l2,k=0])=>`<g transform="translate(${x-147} ${y-60})"><rect width="294" height="120" rx="13" fill="white" stroke="${colors[k]}" stroke-width="1.6"/><path d="M15 12H279" stroke="${colors[k]}" stroke-width="4"/><text x="17" y="43" font-size="20" font-weight="700" fill="${colors[k]}">${head}</text><text x="17" y="74">${l1}</text><text x="17" y="100">${l2}</text></g>`
 const wire=([a,b,label,route])=>{
  const [x,y]=nodes[a],[u,v]=nodes[b],dx=Math.sign(u-x),dy=Math.sign(v-y)
  let points=route|| (x===u?[[x,y+60*dy],[x,v-60*dy]]:[[x+147*dx,y],[u-147*dx,v]])
  const [last,end]=points.slice(-2),deg=Math.atan2(end[1]-last[1],end[0]-last[0])*180/Math.PI
  const X=(last[0]+end[0])/2,Y=(last[1]+end[1])/2
  return `<polyline fill="none" stroke="#55667e" stroke-width="2" points="${points.join(' ')}"/><path fill="#55667e" transform="translate(${end}) rotate(${deg})" d="M0 0L-11 -5V5Z"/><text x="${X}" y="${Y+(end[1]==last[1]?-11:5)}" text-anchor="middle" font-size="15" fill="#344667" style="paint-order:stroke;stroke:#f5f7fb;stroke-width:7">${label}</text>`
 }
 return `<article class="sheet"><h2>${title}</h2><p>${desc}</p><div class="scroll"><svg viewBox="0 0 1200 616" width="1200" height="616" role="img" aria-label="${title}" fill="#23334c" font-size="16"><rect width="1200" height="616" rx="20" fill="#f5f7fb"/>${edges.map(wire).join('')}${nodes.map(box).join('')}</svg></div><div class="legend">${notes.map(x=>'<p>'+x+'</p>').join('')}</div></article>`
}
function design(){
 const coords=[[180,96],[600,96],[1020,96],[180,308],[600,308],[1020,308],[180,520],[600,520],[1020,520]]
 const grid=items=>items.map((s,j)=>[...coords[j],...s.split('|')])
 return [
 diagram('01　HP 단독 서버 구성','부모와 학생의 등록 기기만 허용해요. 집 안에서 먼저 시험하고 외부에서는 사설 VPN을 사용해요. 아직 배포 전이에요.',grid([
 '학생 · 부모|iPhone / iPad / Web|기기별 초안 · 동기화 상태',
 'HP · HTTPS 진입점|집 안 또는 사설 VPN으로 접속|인터넷 직접 공개 금지',
 'Google OIDC|신원 확인만 담당|가족 역할은 서버에서 조회|2',
 'HP · PostgreSQL|가족 권한 · 학습 이력|일정 · 작업 큐 · 버전|1',
 'HP · 웹과 API|세션 · 가족 권한 · 요청 중복 검사|개인 과외와 시험 분석 분리',
 '학생 개인 AI|직접 요청한 힌트만|연결 만료 시 직접 풀이|2',
 'HP 외부 백업|암호화한 DB와 자료 파일|NAS 또는 분리 디스크 · 복원 시험|1',
 'HP · 비공개 파일|원본과 가림 처리본 분리|짧은 유효기간의 접근 권한|1',
 'HP · 시험 분석|내부 대기열 · 별도 실행 권한|가림 처리본만 분석 · 결과 반환|3'
 ]),[[0,1,'HTTPS'],[1,4,'요청'],[4,2,'토큰 검증',[[747,269],[815,269],[815,96],[873,96]]],[4,3,'읽기·쓰기'],[4,5,'힌트'],[4,7,'보관'],[8,4,'작업 조회·결과',[[1020,460],[1020,411],[690,411],[690,368]]],[7,8,'분석 사본'],[3,6,'스냅샷'],[7,6,'암호화 사본']],['접근 제어　세션마다 가족 소속과 자료 소유자를 확인해요. 부모에게 학생 개인 대화와 필기 원본을 기본 공유하지 않아요.','장애 대응　분석만 멈추면 작업은 대기해요. HP 전원이 꺼지면 로그인·조회·동기화와 분석이 모두 중단돼요.']),
 diagram('02　시험지에서 복습까지','학생 또는 부모가 등록해요. 학생이 답안을 확인해요. 아래쪽의 복습과 학습 요약에는 확정한 문항만 반영해요.',grid([
 '01   촬영 · 자료 선택|M4 / B4   이름·번호를 가려요.|잘린 쪽만 다시 촬영해요.',
 '02   분석 요청|E2   보낼 사본을 확인해요.|한 번의 전송에 한 요청 번호',
 '03   자동 접수|E3   같은 요청이면 기존 작업 반환|새로고침해도 진행률 유지|2',
 '06   문항별 대조|E4   내 답과 원본을 확인해요.|모호한 답은 확정 전 보류해요.',
 '05   결과 저장|근거 · 답안 인식 후보 · 신뢰도|학생 정정은 별도 이력으로 보존|1',
 '04   페이지별 분석|HP   사진 보정과 답안 인식|실패한 페이지만 재처리|3',
 '07   학생 정정|E5   직접 입력 또는 재촬영|정정 전후를 같은 문항에 연결',
 '08   확정 결과|E6   점수와 보류 수 분리|정정하면 요약을 다시 계산해요.|1',
 '09   복습 추천|R1   다음 문제는 학생이 선택|P2   가족에게는 공유한 요약만|1'
 ]),[[0,1,'전송본'],[1,2,'작업 ID'],[2,5,'접수 순서'],[5,4,'문항 후보'],[4,3,'완료 알림'],[3,6,'보류'],[6,7,'정정'],[3,7,'확정',[[327,345],[393,345],[393,520],[453,520]]],[7,8,'근거']],['부모 P1 → B1 → B2　진행 상태와 오류만 확인해요. B3에서 정답표를 수정하면 영향을 받은 문항을 다시 확인해요.','비용·연결　한도에 도달하면 대기해요. 다른 계정으로 자동 전환하거나 임의로 추가 결제하지 않아요.']),
 diagram('03　필기·정답·일정의 흐름','각 행은 별개 흐름이에요. 서버가 기록의 소유자와 버전을 확인하고 계정별로 필요한 결과만 돌려줘요.',grid([
 'L2 / Q2   손필기|문제·영상 시점과 획을 연결|기기 안에 먼저 저장',
 'T4   동기화|노트 ID와 기준 버전 전송|전송 실패 시 초안 유지|2',
 'T5   버전 충돌|원본과 다른 기기의 사본 보존|선택 후 L4의 같은 위치로 복귀|1',
 'Q2   문제집 풀이|답안과 힌트 열람 여부 기록|힌트를 요청했어도 실패하면 제외',
 'Q2 → Q5   일괄 채점|미응답 제외 · 문항별 기록|힌트 사용은 연습으로 분리|2',
 'Q6 → Q3   오답 복습|해설과 필기 · 개인 AI 과외|유형 문제 3개 → Q2|1',
 'S3 / P5   일정 작성|학생 또는 부모가 직접 작성|AI 추천은 선택 사항|1',
 '일정 저장|가족 권한과 중복 시간 확인|작성자와 수정 이력 보관|2',
 'S3 / P5   일정|두 역할에 같은 일정 표시|학습 화면으로 이동|1'
 ]),[[0,1,'노트 버전'],[1,2,'충돌 시'],[3,4,'확인'],[4,5,'채점 결과'],[6,7,'저장'],[7,8,'조회']],['복귀　필기장을 닫으면 호출한 강의 시점이나 풀이로 돌아가요. 로그아웃하면 기기의 개인 화면을 잠그고 재인증 전에는 초안을 열지 않아요.','정정　AI 추정과 관찰한 사실을 구분해요. 학생이 정정하면 관련 추천을 재계산하되 원래 풀이 기록은 남겨요.']),
 diagram('04　DB 구성  /  가족과 학습','PostgreSQL 논리 모델 제안이에요. PK는 기본 키, FK는 참조 키예요. 화살표는 기준 테이블에서 참조하는 테이블로 이어져요.',grid([
 'users|PK id · oidc_subject UNIQUE|display_name · status',
 'memberships|PK id · FK user_id, family_id|role · revoked_at',
 'families|PK id · name|created_at',
 'sessions|PK id · FK user_id|device · expires_at · revoked_at',
 'attempts|PK id · FK student_id, item_id|answer · hint_used · score|2',
 'items|PK id · FK material_id|ordinal · prompt · answer_key|1',
 'schedule_events|PK id · FK author_id, student_id|title · start_at · version|1',
 'review_tasks|PK id · FK student_id, attempt_id|FK event_id · due_at|2',
 'materials|PK id · FK student_id|subject · title · type|1'
 ]),[[0,1,'1 : N'],[2,1,'1 : N'],[0,3,'1 : N'],[1,4,'학생 1 : N'],[5,4,'1 : N'],[4,7,'1 : N'],[8,5,'1 : N'],[6,7,'1 : 0..1'],[1,6,'가족 1 : N',[[453,123],[383,123],[383,416],[180,416],[180,460]]]],['student_id와 author_id는 memberships.id를 참조해요. 두 역할은 같은 가족이어야 해요. 사용자와 가족 조합은 중복 등록할 수 없어요.','복습은 채점한 문항에 연결해요. 일정 연결은 선택 사항이에요. 강의별 시청 구간은 별도로 합쳐서 집계해요.']),
 diagram('05　DB 구성  /  분석과 필기','파일 내용은 비공개 저장소에 두고 DB에는 파일 키·버전·처리 상태를 보관해요. PK와 FK 표기는 앞 장과 같아요.',grid([
 'materials|PK id · FK student_id|subject · title · type|1',
 'analysis_jobs|PK id · FK material_id|request_key UNIQUE · status|2',
 'job_pages|PK id · FK job_id, asset_id|page_no · status · retries|2',
 'assets|PK id · FK material_id|storage_key · kind · version|1',
 'items|PK id · FK material_id|ordinal · prompt · answer_key|1',
 'readings|PK id · FK page_id, item_id|candidate · confidence · state|2',
 'notes|PK id · FK student_id, material_id|FK attempt_id · video_sec',
 'note_versions|PK id · FK note_id, asset_id|base_version · device · revision',
 'corrections|PK id · FK reading_id, author_id|before · after · reason · at|3'
 ]),[[0,1,'1 : N'],[1,2,'1 : N'],[0,3,'1 : N'],[0,4,'1 : N',[[270,156],[270,199],[600,199],[600,248]]],[2,5,'1 : N'],[4,5,'1 : N'],[5,8,'1 : N'],[6,7,'1 : N'],[3,7,'획 파일',[[275,368],[275,412],[600,412],[600,460]]]],['job_pages의 작업·쪽 번호와 note_versions의 노트·버전 조합은 고유해요. 재촬영한 파일은 새 버전으로 남겨요.','세션·기기 설정, 복원 이력과 감사 로그는 구현 단계에서 구체화해요. 이 그림은 핵심 관계이며 실행용 스키마는 아니에요.'])
 ]
}
