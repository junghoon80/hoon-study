# Hoon 개발 내역과 Git 이력

[새 PC에서 시작하기](START-HERE.md) · [전체 커밋](https://github.com/junghoon80/hoon-study/commits/main/) · [배포 기록](https://github.com/junghoon80/hoon-study/actions/workflows/pages.yml)

2027년 1월 1일 인계 기준으로 마지막 앱 기능 변경은 `5d300e7`이다. 이후 `dc96797`에서 회귀 검사와 보고서를 보강했다. 이번 인수인계에서는 문서와 README 링크를 추가했다. 새 PC에서 받은 버전의 정확한 커밋은 `git rev-parse HEAD`로 확인한다.

## 커밋별 변경점

| 날짜 | 커밋 | 개발 내용과 확인할 부분 |
| --- | --- | --- |
| 2026-12-12 | [6bd4005](https://github.com/junghoon80/hoon-study/commit/6bd400565a459d65a926b76016e52a3ee0764fa9) | 웹판 최초 공개. 학생 성적·오답·진도·계획, 브라우저 사진 인식과 저장, 펜 풀이 검산, 반별 성적·상담표, 빌드와 Pages 배포를 연결했다. |
| 2026-12-12 | [937f4b0](https://github.com/junghoon80/hoon-study/commit/937f4b0a7e10e262ec647aa313957e0cc283dc01) | 분배법칙 힌트와 음수 계수 안내를 고쳤다. 관련 수식·화면 검사를 추가하고 Pages 액션을 갱신했다. |
| 2026-12-13 | [5d300e7](https://github.com/junghoon80/hoon-study/commit/5d300e71ae071681b444162ef4c04335f89d5dc5) | 주차별 완료·복원, 오답 검색·상태 필터, 사진 인식 작업자 재사용, 탭 간 변경 알림을 적용했다. 필기 수정과 오류 안내, 연속 채점과 상담 대상 검색을 개선했다. |
| 2026-12-13 | [dc96797](https://github.com/junghoon80/hoon-study/commit/dc96797087c96c46d4546d1b40707e0f88e344fe) | 당일 숙제의 터치 완료와 다른 탭 반영을 검사했다. 사용법, 화면 비교와 측정 결과를 정리했다. [배포 결과](https://github.com/junghoon80/hoon-study/actions/runs/48991807648) |

## 이어서 개발할 때 유지할 동작

- **학생**은 예시 기록과 개인 기록을 분리한다. 완료한 주차는 당시 활동을 보관한다. 구형 백업에 주차 기록이 없어도 복원할 수 있어야 한다. 인식 후보가 모호할 때는 학생이 직접 고르며 이미 입력한 글을 보존한다.
- **펜**은 원본 대조 후 검산한다. 수정본과 원래 풀이를 함께 보관한다. 필기 인식 오류와 수학 풀이 오류를 구별한다.
- **학원**은 원생번호의 앞자리 0을 보존한다. 결시와 0점을 구분하고 상담표는 선택한 학생만 인쇄한다. 과거 시험의 명단과 당시 점수를 유지한다.

## 검증 근거와 이력 조회

[첫 공개 검증](../reports/verification.md)에는 브라우저 저장·인식, 시험 검산과 출력 문제의 원인이 있다. [개선 보고서](../reports/quality-2026-12-13.md)에는 단위 95개, Chromium 27개, WebKit 18개 검사와 변경 전후 화면이 있다. 이 수치는 당시 검사 범위에 해당한다. 실물 펜의 체감 지연과 실제 사용자 만족도는 별도 확인이 필요하다.

저장소 루트에서 아래 명령을 순서대로 실행하면 최근 이력, 앱 변경 범위, 기능별 수정 이력을 확인할 수 있다.

```sh
git log -10 --date=short --format="%h %ad %s"
git diff --stat 937f4b0..5d300e7
git log --oneline -- student/
git log --oneline -- pen/
git log --oneline -- classroom/
```
