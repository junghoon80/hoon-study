# 강의부터 30문항 복귀까지 iPad 검증

[체험 시작](../reports/hoon-lecture.html) · [38단계 상태 원본](../reports/lecture-review/steps.json) · [EBS 기술 검토](ebs-ipad.md)

iPad Air 11형 시뮬레이터의 WKWebView에서 가로 1180×820으로 확인했어요. 단계 번호는 0부터 시작해요. 보이는 버튼을 스크립트로 누르고 펜 포인터 이벤트를 합성했어요. 재생은 테스트 시간을 줄이기 위해 8배속으로 진행했어요. 실제 Apple Pencil 감각, 앱 강제 종료나 새로고침 뒤 복구는 검증 범위 밖이에요.

| 단계 | 확인 결과 |
|---|---|
| [0 강의 선택](../reports/lecture-review/step0.png) → [4 준비](../reports/lecture-review/step4.png) | 자체 제작 영상 17.56초 시점에 후보 12개를 확인했어요. 시청 구간으로 수량을 늘리는 시연이에요. |
| [10 종료](../reports/lecture-review/step10.png) → [12 전체](../reports/lecture-review/step12.png) | 90% 이상 시청하고 영상이 끝나면 선택지가 열려요. 30개가 5열 6행에 표시돼요. |
| [17 힌트](../reports/lecture-review/step17.png) → [18 추가 필기](../reports/lecture-review/step18.png) | 24번에서 125% 확대 후 아래로 이동했어요. 힌트를 열어도 13획이 유지됐고 13획을 더 썼어요. |
| [21 다음 문항](../reports/lecture-review/step21.png) → [23 홈](../reports/lecture-review/step23.png) → [24 복귀](../reports/lecture-review/step24.png) | 25번에서 24번으로 돌아와 홈으로 나갔어요. 한 번 눌러 복귀했고 26획 모든 좌표와 배율 125%, 위치 x=0, y=144가 일치했어요. |
| [26 마지막](../reports/lecture-review/step26.png) → [28 첫 문항](../reports/lecture-review/step28.png) → [30 별표](../reports/lecture-review/step30.png) → [31 복귀](../reports/lecture-review/step31.png) | 다시 보기에는 표시한 24번만 남았어요. 재진입해도 필기와 위치가 같았어요. |
| [34 짧게 확인](../reports/lecture-review/step34.png) → [37 유형 연습](../reports/lecture-review/step37.png) | 완료한 강의에서 수량을 다시 선택해 각각 독립된 5개, 15개 세트를 열었어요. |

브라우저에서는 [course-check.mjs](../reports/studio/course-check.mjs)로 1~30번 전체 이동, 이전 필기와 다른 문항 분리, 미응답 29개, 답 1개 부분 채점, 별도 25문항 생성도 확인했어요. 기존 필기·홈·모바일·접근성 자동 검사와 하루·주간 흐름도 통과했어요.
