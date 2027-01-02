# EBSi 공개 수학 강의와 기기 내 문제 준비 실험

[테스트 앱](../tests/ebsi-ipad/Probe.swift) · [문제 패널](../reports/ebsi-ipad/panel.png) · [실행 1](../reports/ebsi-ipad/result.txt) · [실행 2](../reports/ebsi-ipad/repeat.txt)

## 검증한 범위

iPad Air 11형 M4 시뮬레이터에서 H:Study 실험용 네이티브 앱을 실행했어요. 기존 HTML 목업과 별도예요. 공식 [EBSi 강의](https://www.ebsi.co.kr/ebs/lms/player/retrieveLmsPlayerHtml5.ebs?lecGbn=V500&lessonId=LS100030066936&sbjtId=S20240000994&sbjtapplyId=) URL 한 개를 지정했어요. 외부 AI 서비스, EBS 전용 API 키, 제휴 계정, 로그인을 사용하지 않았어요. iPadOS의 WebKit과 [Foundation Models](https://developer.apple.com/documentation/foundationmodels)를 사용했어요.

공식 플레이어의 일반 페이지 제목은 강의명이 아니어서 본문의 수학 강의 제목 줄을 찾았어요. ‘[올림포스 고난도] 공통수학1 (2022 개정) - 29강 이차방정식과 이차함수- 1등급 문제(1)’에서 회차 다음 구절을 단원명으로 추정했어요. 목차 항목은 6개였어요. 첫 실행에서 목차가 제목보다 늦게 나타나 개수가 0으로 잡힌 뒤 대기 처리를 추가했어요. 공식 단원 코드, 영상 화소, 음성, 자막은 사용하지 않았어요.

## 출제 실험

[첫 시도 원본](../reports/ebsi-ipad/unverified-first-run.txt)은 검수 전 오답이 포함된 자료예요. 모델에 문제와 답을 함께 요청하니 판별식 계산 5개가 모두 잘못됐어요. 최종 답만 2개 맞았어요.

개선판은 단원명에 이차방정식과 이차함수가 모두 있는 경우에만 동작해요. 앱이 교점 개수 유형을 지정하고 모델이 정수 계수 후보를 생성해요. 범위와 중복을 확인하고 5개를 골라 앱이 판별식으로 계산해요. [독립 검사](../tests/ebsi-ipad/verify.py)는 꼭짓점이 x축 위인지 아래인지로 다시 계산해요.

| 측정 | 1회 | 2회 |
|---|---:|---:|
| 준비 전 재생 위치 | 0.91초 | 0.85초 |
| 준비 후 재생 위치 | 2.44초 | 2.91초 |
| 생성과 계산 소요 | 1.51초 | 2.04초 |
| 독립 검산 일치 | 5/5 | 5/5 |

두 세트 모두 접하는 유형은 빠졌어요. 난이도도 원 강의의 고난도와 일치한다고 볼 수 없어요. 다음에는 교점 0·1·2개 유형을 할당하고 수준별 검수를 추가해요. 모형이 충분한 후보를 주지 못하면 출제를 중단해요. 수치는 페이지 로딩 시간을 제외한 시뮬레이터 결과예요. 다른 강좌, 실기기, 실제 15·30문항 생성은 미검증이에요.

## 설정형 플레이어 제안

- 기본 설정은 외부 연결을 꺼 둬요. 학생이 선택한 출처별로 공식 플레이어 표시와 단원 추천을 따로 켜요. 로그인은 제공자 화면에 맡겨요. 재생이 안 되면 공식 앱이나 웹으로 열어요.
- 허용된 서비스에 한해 표시된 제목으로 단원을 추천하고 학생이 수정하게 해요. 형식이 바뀌거나 단원이 불명확하면 직접 선택하게 해요. ‘단원 기반 추가 연습’으로 표시해요.
- 자동 화면 녹화를 기본 기능으로 설계하지 않아요. [ReplayKit](https://developer.apple.com/documentation/replaykit)의 AVPlayer 제약과 [FairPlay 녹화 제한](https://developer.apple.com/library/archive/qa/qa1970/)이 있어요. 표본의 보호 방식은 판정하지 않았어요.
- [App Review 지침](https://developer.apple.com/app-store/review/guidelines/) 5.2.2는 제3자 서비스 콘텐츠의 접근과 표시에도 해당 서비스 약관상 허용을 요구해요. 요청 시 근거를 제출해야 해요. 2.5.14는 사용자 활동 기록에 명시적 동의와 명확한 표시를 요구해요. 개인 데이터를 외부 AI에 보낼 경우 5.1.2에 따라 고지와 명시적 허락을 검토해요. [EBS 이용약관](https://sso.ebs.co.kr/policy/termsInfo)상 정보 이용 제한도 별도로 확인해야 해요. 학생의 구독과 앱 사업자의 사용 권한을 구분해요.

## 재실행

Apple Silicon Mac에서 Foundation Models를 사용할 수 있는 iPadOS 26 이상 시뮬레이터를 부팅하고 저장소 루트에서 `bash tests/ebsi-ipad/run.sh <시뮬레이터UDID>`를 실행해요. 임시 결과 폴더가 출력돼요. 테스트가 끝나면 `xcrun simctl uninstall <시뮬레이터UDID> local.hstudy.lessonprobe`로 테스트 앱을 정리해요.
