# 강의 문제집 재심 결과

[학생 문제집](../reports/hoon-field.html)에서 과학의 추가 연습을 열 수 있어요. [검토실](../reports/hoon-dual.html)에서는 주황색 번호를 누르면 보류 이유와 원문을 볼 수 있어요. [전체 CSV](../reports/field/items.csv)와 검토실은 내부 자료예요.

## 무엇이 달라졌나요?

기존 180건 중 지난번 Codex가 재심한 30건을 같은 발문과 같은 보기 순서로 다시 풀었어요. 정답표와 기존 해설, 상대 모델의 응답은 전달하지 않았어요. iPad 시뮬레이터의 Apple Foundation Models와 Mac의 MLX Qwen3 4B Instruct 2507 4bit를 사용했어요. 두 번째에는 자료를 요약한 원리를 제공했어요. 일부 요약은 답을 직접 시사하므로 독립적인 실력 향상으로 해석할 수 없어요.

|30건 중 정답과 일치한 판정|자료 제공 전|자료 제공 후|
|---|---:|---:|
|Apple|16|16|
|Qwen|19|26|
|둘 다 일치|9|14|
|한쪽 이상 불일치 또는 응답 실패|21 (70.0%)|16 (53.3%)|

정답 이외의 판정과 응답 실패를 함께 센 비율은 16.7%p 줄었어요. 동일한 문항에서 검토 조건을 바꾼 실험이에요. 자료를 대조한 결과 정답표 30건 중 교체할 답은 발견하지 못했어요. 126번은 근거가 빠졌고 175번은 폐지 주체가 잘못돼 추가로 보류했어요. 문항 자체의 오류율이 0%라고 결론 내릴 수 없어요.

|과목|재심 통과 / 대상|기존 30건 중 유지|별도 연습 통과|
|---|---:|---:|---:|
|국어|2 / 9|23|—|
|영어|3 / 6|27|—|
|수학|2 / 5|27|—|
|과학|2 / 2|30|3 / 6|
|통합사회|1 / 4|27|—|
|한국사|2 / 4|28|—|

기존 150건은 이전 검토 결과를 유지했어요. 총 165건을 학생 파일에 포함했어요. 기존 강의 세트는 회차마다 5개 또는 10개가 있어야 열려요. 추가 연습은 부족한 회차를 채우는 데 쓰지 않았어요.

## 공식 자료와 풀이 근거

각 문항에 [참고 기관, URL, 적용한 원리와 판정값](../reports/dual/references.json)을 기록했어요. [EBSi 재생 시점](../reports/field/playback.json)은 앞서 확보한 강의 기록을 사용했어요. 이번에는 영상을 다시 재생하지 않았어요. 기관의 규칙이나 개념을 확인하고 수식은 별도로 계산했어요. 기관이 이 문제의 정답을 인증한 것은 아니에요.

- 국어는 [국립국어원 표준 발음법](https://www.korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0002)과 한국어기초사전으로 대조했어요.
- 영어는 [British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-perfect?page=1)과 [UT Dallas](https://somwritinglab.utdallas.edu/studentsuccess/files/Subject_Verb_Agreement.pdf)를 참고했어요. 31번의 한국어 문법 용어는 [국립국어원](https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo=76976)에서 확인했어요. 41번은 EBSi 강의에서 제시한 분류에서만 3×4를 적용해요.
- 수학은 [Rice OpenStax 다항식](https://openstax.org/books/college-algebra-corequisite-support/pages/1-5-factoring-polynomials)을 참고하고 전개와 대입을 병행했어요. 86번에서 두 모델이 선택한 (x+1)(x−5)는 중간항이 −4x여서 탈락했어요.
- 과학은 [OpenStax 운동 방정식](https://openstax.org/books/university-physics-volume-1/pages/3-key-equations)을 적용했어요. 186번은 두 모델 모두 변위 −12 m를 이동 거리로 잘못 골랐어요.
- 사회는 [호주 통계청](https://www.abs.gov.au/statistics/understanding-statistics/statistical-terms-and-concepts/correlation-and-causation), [영국 통계청](https://service-manual.ons.gov.uk/data-visualisation/guidance/axes-and-gridlines), [ILO](https://ilostat.ilo.org/databases/lfs/description/), [OECD](https://www.oecd.org/content/dam/oecd/en/publications/reports/2005/11/oslo-manual_g1gh5dba/9789264013100-en.pdf)를 대조했어요.
- 한국사는 [국사편찬위원회](https://contents.history.go.kr/front/tg/view.do?ganada=&levelId=tg_002_0510&pageUnit=10&treeId=0104)와 [한국학중앙연구원](https://encykorea.aks.ac.kr/Article/E0044283)을 참고했어요.

## 자동 수정 실험

과학 등속 운동 강의의 개념으로 서술형, 위치 그래프, 방향 그림을 두 개씩 만들었어요. 그래프 좌표와 그림의 방향은 텍스트로 모델에 전달했어요. 그림 자체를 AI가 읽는 시험은 진행하지 않았어요.

Qwen으로 보기와 검산값 없이 [숫자와 단위 초안](../reports/dual/numeric.json)을 별도로 생성했어요. 36토큰 제한에서 181·184번은 답이 잘렸고 182번은 맞는 수치에 설명을 붙였어요. 숫자와 단위 한 줄 규격 실패가 3/6에서 재계산 후 0/6으로 줄었어요. 읽을 수 있는 수치 4개에서 오답은 발견하지 못했어요. 수치 오류 개선 폭은 추정할 수 없어요.

발문이나 자료를 교체하지 않고 원자료의 부호와 좌표로 정답 칸을 다시 계산했어요. 재계산 결과를 포함한 두 보기를 두 모델에 다시 전달했어요. 182·186번은 두 차례 모두 통과하지 못했어요. 183번은 Apple이 재검사에서 6 m/s와 7 m/s를 모두 정답으로 인정해 추가 보류했어요. 검산값과 두 모델의 동시 일치율은 4/6에서 3/6으로 낮아졌어요. 181번은 학생이 작성한 풀이를 예시와 직접 비교해요. 자동 부분 점수는 매기지 않아요.

## iPad 검증과 재현

[1180×820 실행 기록](../reports/dual/ipad.json)에 학생 18단계, 검토실 6단계를 남겼어요.

1. [국어 편성](../reports/dual/student-1.png)에서 부족한 세트가 잠기는지 확인했어요. 6과목 15문항과 과학 30문항을 순회하며 제출과 해설, 마지막 위치 복원을 확인했어요. 이전 저장값으로 보류 ID를 넣어도 열리지 않았어요.
2. [서술형](../reports/dual/student-14.png) 입력 후 다시 열어 답을 확인했어요. [감소 그래프](../reports/dual/student-16.png)의 좌표, [그림](../reports/dual/student-17.png)의 화살표를 확인했어요.
3. 검토실 36건을 순회하고 [86번](../reports/dual/review-1.png)과 [186번](../reports/dual/review-5.png)의 차단 이유를 확인했어요. 학생용 파일에 보류 발문과 레코드가 없고 편성에 보류 ID가 없는지도 검사했어요.
4. 정적 파일을 분리한 목업이에요. 내부 HTML, CSV, 모델 기록을 학생 서버에 함께 배포하면 안 돼요. 운영 전에는 서버 권한과 기존 내려받기 자료 회수, 교과 교사의 독립 검수가 필요해요.

저장된 응답으로 아래 명령을 실행해요. 검토 입력이나 출처, 모델 응답이 수정되면 checked.json과 일치하지 않아 보류해요. 새 검토 결과는 근거까지 확인한 후에만 해당 서명을 갱신해요.

```sh
node reports/studio/build.mjs
node reports/studio/field/export.mjs
node reports/studio/field/check.mjs
node reports/studio/field/dual-check.mjs
bash tests/ebsi-ipad/dual-ui.sh "$UDID" field
bash tests/ebsi-ipad/dual-ui.sh "$UDID" dual
python3 tests/ebsi-ipad/dual-evidence.py "$STUDENT_DIR" "$REVIEW_DIR"
```
