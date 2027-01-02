# Hoon Study 가족 학습 스튜디오

[목업](../hoon-studio.html)을 내려받아 JavaScript를 허용한 브라우저로 열어요. 외부 요청 없이 동작하고, 영상과 지도도 파일에 들어 있어요. 실제 학습 기록을 넣지 마세요. 학습 상태는 탭 메모리에서만 유지해요. 검토 의견은 브라우저가 허용하면 로컬에 저장하고, 파일을 옮기기 전에 의견 메뉴에서 JSON으로 내려받아요.

## 일주일 사용성 검토

[검증 보고서](../../docs/week-review.md)와 [일주일 체험판](../hoon-week.html)을 참고해요. 일반 목업은 오프라인으로 사용해요. 같은 컴퓨터의 서로 다른 브라우저에서 확인할 때만 저장소 루트에서 `node reports/studio/sync-demo.mjs`를 실행하고 출력된 주소를 열어요. 실행한 컴퓨터에서만 유효한 주소예요. 서버를 종료하면 메모리에 둔 데이터가 사라져요.

## 체험 순서

[하루 체험 기록](../../docs/day-review.md)과 [시나리오 PDF](../hoon-day.pdf)를 먼저 확인해요. 상단 하루 체험 버튼에는 예시 계정과 입력 순서가 있어요.

[조사 근거와 체험 순서](../../docs/workbook-research.md)를 함께 읽어요.

1. 학생 홈에서 바로 문제집을 열고 iPad의 숫자 답란에 5와 8을 각각 써요. 한꺼번에 채점하고 오답 해설에서 이유를 필기해요. AI 선생님에게 설명을 듣고 비슷한 문제를 만들어요.
2. 강의가 넓게 시작하면 오른쪽 위에서 필기장을 열고 같은 자리에서 접어요. 플레이어에서만 전체 화면을 전환해요. 90% 이상 시청하면 자동으로 완료돼요.
3. 부모 홈에서 시험지를 등록하고 학생 홈에서 분석 결과를 확인해요. 두 역할의 일정에서 같은 일정을 수정해요.
4. 설정에서 로그아웃해요. 미전송 필기가 있으면 보관함에서 동기화하거나 충돌을 확인해요. 부모의 가족 설정에서 iPad를 잠그고 학생 iPad 화면을 확인해요.
5. 연결 지도에서 화면 축소판을 켜거나 전체 목업에서 역할별로 검색해요. 기기 비교는 현재 화면을 iPad 11형 가로, 웹, 폰 세로로 보여줘요. 폰 가로는 추가 버튼에서 열어요. 의견과 확정 표시는 기기별로 나뉘어요.

상단 역할 버튼·목적지 선택·지도·가이드는 검토자가 화면으로 바로 들어가는 도구예요. 실제 인증 통제가 아니에요. 내부 이전과 Escape는 체험 이력을 따라가요. 브라우저의 뒤로가기는 이 파일을 벗어나요. 시스템 설계는 운영 제안이에요. [화면별 PDF](../hoon-screens.pdf)와 [기술 설계 PDF](../hoon-system.pdf)는 별도로 열 수 있어요.

## 운영 환경

[HP 단독 서버 계획](../../docs/hp-first.md)을 기준으로 해요. 목업과 로컬 시연 서버는 운영용 인증과 권한 검사가 없으므로 실제 학생 자료를 넣지 않아요.

## 구현 시 API 초안

가족 소속과 자료 권한은 서버에서 확인해요. 역할은 요청 본문에서 받지 않아요. 성공은 `{ "data": {}, "requestId": "r1" }`, 실패는 `{ "error": { "code": "VERSION_CONFLICT", "message": "다른 기기에서 변경했어요.", "retryable": false }, "requestId": "r1" }` 형태를 제안해요.

| 작업 | 요청 내용 | 정상 응답 | 예외와 복구 |
|---|---|---|---|
| POST /analysis-jobs | materialId, maskedAssetIds, requestKey | 202 jobId, status | 중복 키는 같은 작업을 반환해요. 미가림 자료는 422로 알려요. |
| GET /analysis-jobs/{id} | 작업 번호 | 200 status, pages, heldCount | 가족 범위 밖은 거절해요. 실패한 페이지만 다시 처리해요. |
| POST /workbooks/{id}/submit | answers[], revision, requestKey | 200 results[], unanswered[] | 중복 제출은 시도 횟수에 합산하지 않아요. |
| POST /readings/{id}/corrections | answer, baseVersion | 201 correctionId, itemVersion | 학생 정정과 공식 정답표 버전을 따로 기록해요. |
| POST /notes/{id}/versions | baseVersion, strokesAssetId, videoSec | 201 revision | 409이면 두 사본을 보존하고 비교해요. |
| POST /family/events | title, startAt, studentId | 201 eventId, version | 같은 시각이면 409로 알려요. 작성자는 세션으로 확인해요. |
| DELETE /sessions/current | 현재 세션 | 200 revoked | 만료 시에도 로컬 화면을 잠그고 모든 탭의 접근을 재확인해요. |

## 다시 만들기

저장소 루트에서 설치된 Node.js와 Playwright를 사용해요. Chromium 경로는 HOON_CHROMIUM으로 지정할 수 있어요. build.mjs는 기존 hoon-atlas.html의 화면 정보와 첫 SVG, lesson-demo의 영상과 자막을 읽어요. model.mjs에서 이전 지도의 명칭과 동선을 갱신하고 workbook.js와 pen/recognition.mjs를 합쳐요.

```sh
node reports/studio/build.mjs
node reports/studio/journey.mjs
node reports/studio/journey.mjs --landscape
node reports/studio/weekly-check.mjs
node reports/studio/replay-test.mjs
node reports/studio/check.mjs
node reports/studio/accessibility.mjs
node reports/studio/print.mjs
node reports/studio/lecture.mjs
```

목업은 실제 전송·채점 서비스·영속 DB·백업을 호출하지 않아요. 6개 과목의 예시 단원을 사용해요. iPhone과 iPad는 브라우저 레이아웃으로 검토하고, Apple Pencil·권한 창·멀티태스킹과 화면 회전은 별도로 시험해요.
