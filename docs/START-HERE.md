# 새 PC에서 Hoon 개발 이어가기

[Mac이나 새 Codex 대화에서 기획·디자인 작업 이어가기](../HANDOFF.md)

이 저장소에는 학생 학습 공간, 펜 풀이 노트, 학원 상담 도구가 함께 들어 있다. [개발 내역과 커밋별 변경점](HISTORY.md) · [사용법과 공개 주소](../README.md)

## 처음 받을 때

Git과 Node.js 22 이상을 준비한다. 개발 환경은 [CI 설정](../.github/workflows/pages.yml)과 같은 Node.js 26 LTS를 권장한다. Windows 명령 프롬프트와 macOS 터미널에서 같은 명령으로 시작할 수 있다. Windows에서 프로젝트 전용 npm을 사용하는 방법은 [실행과 테스트](../README.md#실행과-테스트)를 참고한다.

```sh
git clone https://github.com/junghoon80/hoon-study.git Hoon-Study
cd Hoon-Study
git status --short --branch
git log -5 --oneline --decorate
npm ci --include=dev
npm test
npm run build
npm start
```

이미 복제한 폴더에서는 `git clone`을 건너뛴다. `git fetch origin` 후 `git status --short --branch`를 확인한다. `main`에 로컬 변경이 없고 원격보다 뒤처졌을 때만 `git pull --ff-only`로 갱신한다. 커밋이 양쪽에 있으면 `git log --left-right --oneline HEAD...origin/main`으로 차이를 먼저 확인한다.

## 첫 실행 확인

터미널을 열어 둔 채 아래 링크를 임시 브라우저 프로필로 연다. 미리보기는 이 PC에서만 접속할 수 있다. `Ctrl+C`로 서버를 멈춘다.

| 확인할 화면 | 성공 기준 |
| --- | --- |
| [예시 학생](http://127.0.0.1:4173/?example=1) | 오늘의 숙제를 완료하고 취소한다. 학습 계획에서 1주차를 완료하면 진행 표시가 바뀐다. 예시 모드는 새로고침하면 초기화된다. |
| [펜 예제](http://127.0.0.1:4173/pen/#example) | 원본 대조를 확인하고 풀이를 검산한다. 원래 풀이의 전개 오류와 고친 풀이 세 줄의 결과를 비교한다. |
| [학원 상담](http://127.0.0.1:4173/classroom/) | 예시 반에서 학생을 선택하고 인쇄 미리보기에 해당 학생만 나오는지 확인한다. |

브라우저 검사는 처음 설치하거나 Playwright 버전을 바꿀 때 해당 버전의 Chromium Headless Shell을 준비한 뒤 실행한다. Linux에서 시스템 라이브러리가 필요하면 `npx playwright install --with-deps --only-shell chromium`을 사용한다.

```sh
npx playwright install --only-shell chromium
npm run test:browser
```

[빌드 스크립트](../scripts/build.mjs)가 매번 `dist/`를 다시 만든다. 소스를 수정한 뒤에는 다시 빌드하고 화면을 새로고침한다. 새 파일을 추가하면 복사 목록도 확인한다. 사진 인식용 언어 파일을 찾지 못하면 저장소 루트에서 `npm ci --include=dev`와 `npm run build`를 다시 실행한다.

## 작업별 시작점

| 작업 | 관련 코드 | 관련 검사 |
| --- | --- | --- |
| 오늘 화면과 4주 계획 | [홈](../student/study-home.mjs) · [계획](../student/planner.mjs) · [추천](../student/curriculum.mjs) | [학생 화면](../tests/student-browser.test.mjs) · [주차 저장](../tests/student/progress.test.mjs) |
| 성적·수업·오답·백업 | [화면 동작](../student/app.mjs) · [검증과 병합](../student/core.mjs) · [저장](../student/device.mjs) · [사진](../student/ocr.mjs) | [복원과 일정](../tests/student-flow-browser.test.mjs) · [OCR](../tests/ocr-browser.test.mjs) |
| 학교 공지 | [자료 선택](../student/guide-snapshot.mjs) · [갱신](../scripts/refresh-guides.mjs) | [학교별 확인](../tests/student-guide.test.mjs) |
| 펜 풀이 | [입력](../pen/pen.mjs) · [인식](../pen/recognition.mjs) · [검산](../pen/math.mjs) · [저장](../pen/notebook.mjs) | [수식](../tests/pen-model.test.mjs) · [브라우저](../tests/pen-browser.test.mjs) |
| 학원 상담 | [화면 동작](../classroom/app.mjs) · [점수 규칙](../classroom/model.mjs) · [저장](../classroom/storage.mjs) | [점수와 상담](../tests/model.test.mjs) · [브라우저](../tests/browser.test.mjs) |

## 다음 작업

1. iPad와 Apple Pencil에서 지수·부호를 평소 속도로 쓰고 필기 지연과 손바닥 오입력을 확인한다. 원본 필기와 인식한 식을 먼저 비교하고 다음으로 검산 결과를 확인한다.
2. 가상 문제 파일을 휴대폰으로 옮겨 사진과 두 풀이가 유지되는지 확인한다. 교재 사진은 이름과 학번을 가리고, 상담표는 가상 반으로 실제 인쇄를 확인한다.
3. 변경은 별도 브랜치에서 진행한다. 웹 소스를 바꾸면 `npm test`, `npm run build`, `npm run test:browser`와 관련 화면을 확인한다. `main` 푸시는 학교 공지 갱신과 Pages 배포를 실행한다. 로컬 빌드는 저장소의 자료를 사용하므로 공개 사이트와 공지 확인일이 다를 수 있다.

## 개인 기록 이전

기록은 접속 주소와 브라우저 프로필별로 저장된다. Git을 복제해도 개인 기록은 따라오지 않는다. 기존 PC에서 사용하던 주소와 프로필로 열고, 새 PC에서 사용할 주소에 복원한다. 새 PC에 기존 기록이 있으면 교체 전에 먼저 내보낸다.

- 학생은 **설정 → 파일 백업**에서 사진 포함 여부를 정해 내보낸다. 복원 시 기록 건수와 완료 주차를 확인한다.
- 펜 풀이는 각 문제를 **문제 파일 내보내기**로 옮긴다. 새 PC에서 파일을 불러온 뒤 **저장**을 누른다.
- 학원은 예시 반을 종료한 뒤 **백업·복원**에서 반 파일을 옮긴다.

백업 파일은 평문이다. 개인 기록, 실제 사진, 인증 정보는 Git과 공유 폴더에 넣지 않는다.
