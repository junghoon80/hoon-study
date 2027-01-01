# Hoon Study 작업 이어가기

Mac의 새 Codex 대화에 아래 한 줄을 입력하면 돼요.

> https://github.com/junghoon80/hoon-study/blob/main/HANDOFF.md 를 읽고 안내에 따라 프로젝트를 이어서 진행해 줘.

## 새 작업 환경에서 먼저 할 일

1. 현재 폴더와 Git 원격 주소를 확인해요. 저장소가 없으면 작업 가능한 위치의 새 폴더에 아래 명령으로 받아요. 다른 프로젝트나 기존 변경은 덮어쓰지 않아요.

   ~~~sh
   git clone -b main https://github.com/junghoon80/hoon-study.git hoon-study
   cd hoon-study
   ~~~

2. 기존 복제본이면 `git status -sb`, `git remote -v`, `git log -1 --oneline`을 확인해요. 원격이 맞으면 `git fetch origin`을 실행해요. 깨끗한 main이 원격보다 뒤처진 경우에만 `git pull --ff-only`로 갱신해요. b49aa39는 이전 디자인 기준점이에요. 최신 main을 사용해요.
3. [프로젝트 규칙](AGENTS.md)과 이 문서, [화면 점검표](docs/screen-review.csv)를 읽어요. 저장소만으로 첫 검토를 시작할 수 있어요. 이전 대화, ZIP, 계정 정보는 필요 없어요.
4. [전체 화면 흐름](reports/hoon-study-page-flow.html), [메뉴별 예시](reports/flow-actions.json), [강의 시안](reports/hoon-study-cinema.html), [색상 비교 PDF](reports/hoon-study-agy02.pdf)를 확인해요. HTML은 로컬 브라우저로 열어요. Figma 권한이 없더라도 웹에서 점검을 이어가요.

## 다음 작업 · 2027-01-02 기준

학생 로그인 → 오늘 → 수학 → 영상 강의 → 오른쪽 필기장 → 독립 풀이 → 채점 → 복습 → 로그아웃을 시안에서 직접 따라가요. 아래의 화면 ID 경로를 참고해요. 검토가 끝난 항목은 점검표에서 건너뛰고 다음 미완료 항목부터 진행해요.

- 첫 결과물은 화면별 누락 기능과 예외 처리를 기록한 점검표예요. 확인한 동작과 미구현 사항, 결정이 필요한 내용은 구분해요. 시안 이동만으로 구현 완료나 실기기 검증을 표시하지 않아요.
- 이어서 보호자 승인과 반려, 과목별 상세, 자료 등록을 점검해요. 핵심 디자인 방향이 정해지면 공통 디자인과 API, 파일별 담당을 정리하고 iPad 필기 실험을 계획해요.
- 실제로 검토한 결과를 표와 이 문서의 다음 작업에 반영해요. 사용자가 결정할 부분만 질문하고, 이미 정한 방향은 유지해요.

## 프로젝트 링크와 개발 환경

Mac에서 Xcode와 iPad를 이용한 필기감 검증을 우선할 계획이에요. 상시 서버와 배치 작업은 별도 환경에 두는 방향이에요.

- [공개 저장소](https://github.com/junghoon80/hoon-study) · [기준 커밋](https://github.com/junghoon80/hoon-study/commit/b49aa396da815fa76b5bf76a4dc4d749e35fdc5b) · [기존 개발 환경 안내](https://github.com/junghoon80/hoon-study/blob/main/docs/START-HERE.md)
- [기존 학생 웹](https://junghoon80.github.io/hoon-study/?example=1) · [펜 노트](https://junghoon80.github.io/hoon-study/pen/#example) · [학원 상담](https://junghoon80.github.io/hoon-study/classroom/)은 기존 제품을 확인하는 주소예요. 새 시안은 저장소 reports 폴더에 있고 Pages 빌드에는 포함되지 않아요.
- [Figma 전체 지도](https://www.figma.com/design/E2wYpuhD0TuHRe5P7GVmxj?node-id=5-2) · [72개 분기 트리](https://www.figma.com/design/E2wYpuhD0TuHRe5P7GVmxj?node-id=5-3) · [프로토타입](https://www.figma.com/proto/E2wYpuhD0TuHRe5P7GVmxj/Hoon-Study?node-id=5-2&starting-point-node-id=5%3A2&scaling=contain) · [학생 홈](https://www.figma.com/design/E2wYpuhD0TuHRe5P7GVmxj?node-id=2-10) · [보호자 홈](https://www.figma.com/design/E2wYpuhD0TuHRe5P7GVmxj?node-id=2-64)
- 같은 Figma 계정으로 열고 필요하면 새 환경의 커넥터를 다시 연결해요. 편집 원본은 Figma에 있어요.

## Mac에서 시안과 기존 웹 실행하기

시안은 의존성 설치 없이 열 수 있어요. 기존 웹 개발은 Node.js 22 이상이 필요하며 CI에서는 26을 써요. 저장소 루트에서 실행해요.

~~~sh
open reports/hoon-study-page-flow.html
open reports/hoon-study-cinema.html
open reports/hoon-study-agy02.pdf
~~~

~~~sh
npm ci --include=dev
npm test
npm run build
npm start
~~~

[로컬 웹](http://127.0.0.1:4173/)을 열고 종료할 때 Ctrl+C를 눌러요. 브라우저 테스트는 npx playwright install --only-shell chromium 후 npm run test:browser로 진행해요. 패키지와 브라우저 설치에는 네트워크가 필요할 수 있어요. Windows에서는 open 대신 파일을 직접 열고 필요하면 npm.cmd를 써요.

## 현재 구현 범위

- 기존 웹은 student, pen, classroom 세 영역이고 브라우저별 IndexedDB를 사용해요. Git 복제만으로 학생 기록과 사진은 이동하지 않아요. 필요하면 기존 기기의 각 도구에서 개별 내보내기를 하고 개인 보관함으로 옮겨요.
- 새 기획은 2027년 고1 입학, 2027~2029년 고교 과정, 2029년에 치르는 2030학년도 수능을 준비하는 가족용 학습 도구예요. 수익화 계획은 없어요. 국어·영어·수학·과학 우선이고 통합사회·한국사는 확장 후보예요. 교육과정·입시 공지는 적용 시점에 다시 확인해요.
- 게임보다 학습과 직접 조작을 우선해요. 국어 지문 근거, 영어 구문, 수학 그래프와 손풀이, 과학 실험 자료 해석이 주요 예시예요. 외부 서비스는 효용이 확인된 경우만 연결해요. EBS와 구독 강의는 우선 공식 링크로 이동하고 재생·자막·시점 접근은 플랫폼별로 검토해요.
- 새 iPad 앱, 실제 Google 로그인, 역할 기반 API, PostgreSQL, HP 작업 큐, 자동 백업은 아직 구축 전이에요. 기존 classroom은 학원 상담용이고 새 보호자 관리자 화면과 기능이 달라요. Figma와 웹 흐름도는 화면 명세와 이동 시연이에요. 실제 기능 완성률로 계산하지 않아요.

## 디자인과 화면 점검

1. reports/hoon-study-page-flow.html은 12개 영역, 공통 6개·학생 54개·보호자 12개로 구성돼요. 72개에는 서랍·처리 상태도 포함돼요. 트리는 화면당 대표 진입 경로 하나를 그려요. 상세에서 추가 진입과 복귀를 확인해요. 228개 기존 경로와 219개 메뉴 동작(이동 172개, 상태 예시 47개)은 서로 겹쳐요. reports/flow-actions.json은 각 화면 항목 순서에 맞춘 [예시, 목적지] 배열이고 같은 ID는 화면 내 상태예요.
2. reports/hoon-study-cinema.html에서 AGY 02 갤러리 룸을 먼저 봐요. 넓은 영상과 오른쪽 필기장이 사용자 선호예요. 현재 721px 이상은 오른쪽, 좁은 폰은 아래예요. #5-1 라벤더 가는 선, #5-2 코발트 단색 면, #5-3 민트 두 톤, #5-4 앰버 야간을 비교해요. #5는 닫힌 상태, #gallery는 전체 목록이에요. 색상과 아이콘은 미확정이에요. 최신 비교본은 hoon-study-agy02.pdf이고 hoon-study-cinema.pdf와 hoon-study-24-screens.pdf는 이전 시안이에요.
3. reports/cinema-demo의 player.js, style.css, shell.html을 수정한 뒤 저장소 루트에서 node reports/cinema-demo/build.mjs를 실행해요. reports/lesson-demo의 영상과 자막을 재사용해요. 웹 시안의 필기는 새로고침 후 사라져요. 웹과 Figma는 자동 동기화되지 않아요.
4. 학생 핵심 경로는 A1 → A2 → S1 → S2 → K3 → L1 → L2 → L4 → L6 → Q1 → Q2 → Q4 → Q5 → R3 → S1 → T1 → A6 → A1이에요. 오답이면 Q6 → R2, 판독 보류는 E5, 필기 충돌은 T4 → T5를 검토해요. 보호자는 A1 → A2 → P1 → B1 → B2 → B3 → B4 → P1 → P6 → A6 → A1이에요. E2 요청이 B1에 전달되고 검수 후 E4에 반영돼요. P5 제안은 S6에서 학생이 선택해요. 역할 간 데이터 전달과 다른 역할의 화면 접근을 구분해요.
5. docs/screen-review.csv의 검토·구현·검증 열은 새 설계 기준이에요. 먼저 학생 핵심 경로의 빈 상태, 로딩, 오류, 저장·복구, 거절, 접근 권한과 복귀를 확인해요. 이어 보호자 승인·반려, 각 과목과 자료 등록을 검토해요. 실제 UI 시안, 앱 구현, 실기기 검증을 별도로 기록해요.

## 학습 규칙과 기술 방향

- AI가 추천하고 학생이 선택해요. 먼저 스스로 풀고 요청하면 단계별 힌트를 줘요. 정답도 재풀이하고 과거 오답은 추가 확인해요. 일반 유형은 다른 날 독립 정답 2회, 과거 오답은 변형을 포함해 3회로 졸업시키는 안이 있어요. 힌트 사용과 당일 반복을 제외하는 기준과 간격은 검토 중이에요.
- 장기 기억은 풀이 이력, 채점 근거, 성적, 단원별 약점, 교정 기록을 DB에 남겨요. 검증된 사실과 AI 추론을 구분하고 학생 정정 시 요약을 갱신해요. 관련 기록만 골라 AI에 전달하는 방향이에요.
- iPad는 SwiftUI·PencilKit·PDFKit을 후보로 두고 손바닥 거부, 지연, 확대, 지우개, 실행 취소, 회전, 강의 시점 메모와 오프라인 복구를 실제 기기에서 먼저 시험해요. 폰은 촬영·간단 확인, 웹은 보호자 관리와 복습을 고려해요. 영상으로 문제집 자동 분리하는 기능은 후순위예요.
- OCI ARM에 별도 앱과 PostgreSQL, 기존 Nginx 연동을 우선 검토해요. 배포 전 다시 확인해요. 운영 변경은 없었어요. HP가 작업을 가져가 이미지 보정·분석을 처리하고 암호화된 Drive 백업과 NAS 원본 보관을 검토해요. 실제 복원 시험이 필요해요.
- 앱 로그인은 Google OIDC와 서버의 계정별 역할 확인을 구상해요. 부모 승인 시험지 일괄 분석과 학생 개인 과외의 AI 계정을 분리해요. Windows 실험에서는 ChatGPT 구독 로그인 후 Responses API 호출을 실험했어요. 앱 내장이나 학생용 운영 연동이 보장된 것은 아니에요. 대상 계정 자격과 공식 지원 범위를 다시 확인해요. 인증 정보 공유나 부모 계정 자동 대체는 계획하지 않아요.
- 기존 시험에서 Astra 가로 800px는 수학 10쪽 26문항을 모두 맞혔고 총 12,220토큰을 사용했어요. 표본이 작고 손글씨·부호 오판이 있어요. 불확실한 판독은 사용자 확인을 거쳐요. reports/hoon-study-model-benchmark.csv, hoon-study-handwriting-test.md, hoon-study-error-diagnosis.md, hoon-study-video-test.md를 참고해요.
- 나머지 근거는 reports/ 아래 hoon-study-master-report.html, hoon-study-2027-2029.html, hoon-study-global-tools.html, hoon-study-subject-lab.html, hoon-study-architecture.html, hoon-study-oci-check.html, hoon-study-oci-drive.html에 있어요. 오래된 대안보다 이 문서의 최신 사용자 선택을 우선해요.

## 검증 범위와 자료 관리

Windows의 새 복제본에서 단위 테스트 95개와 웹 빌드를 확인했어요. Chrome에서 시안 이동과 영상·필기·색상 전환을 확인했어요. Mac 빌드, 실제 Apple Pencil 필기감, 운영 로그인과 로그아웃 후 접근 차단은 미검증이에요.

Windows 전용 인증 실험 도구와 개인 학습 기록은 공개 저장소에 포함하지 않아요. 비밀 키, 토큰, 학생 원본 자료를 커밋하지 않아요. main에 푸시하면 GitHub Pages 워크플로가 실행돼요.
