// Each entry points to the guide for a specific admission year. The year of
// publication can be one year earlier. prep is Hoon's study activity.
const checkedOn = '2026-12-12'
// The two published SNU tables agree for these seven application units.
const snuCourseNotes2026and2027 = {
  '컴퓨터공학부': '컴퓨터공학부의 핵심 권장과목은 미적분과 확률과 통계입니다.',
  '기계공학부': '기계공학부는 물리학Ⅱ, 미적분, 기하를 핵심 권장과목으로, 확률과 통계를 권장과목으로 제시합니다.',
  '수리과학부': '수리과학부는 미적분, 확률과 통계, 기하를 핵심 권장과목으로 제시합니다.',
  '국어국문학과': '국어국문학과는 특정 권장과목을 지정하지 않았습니다. 학교는 이런 모집단위에 지원하는 학생에게 진로와 적성에 따라 선택과목을 이수하도록 권합니다.',
  '경제학부': '경제학부의 권장과목에는 미적분과 확률과 통계가 있습니다.',
  '경영대학': '경영대학은 특정 권장과목을 지정하지 않았습니다. 학교는 이런 모집단위에 지원하는 학생에게 진로와 적성에 따라 선택과목을 이수하도록 권합니다.',
  '간호대학': '간호대학은 생명과학Ⅰ과 생명과학Ⅱ를 권장과목으로 안내합니다.'
}

export const schools = [
  {
    id: 'hana',
    name: '하나고등학교',
    type: 'high',
    noticeUrl: 'https://www.hana.hs.kr/admission/noticeList.do',
    majors: [],
    guides: [
      {
        year: 2027, kind: '고입', title: '2027학년도 하나고등학교 신입생 입학전형 요강',
        url: 'https://www.hana.hs.kr/admission/noticeDetail.do?bbs_idx=59787',
        scope: '신입학 2단계', checkedOn,
        facts: ['2단계 대상자는 면접과 체력 검사에 참여합니다. 학교는 자기소개서 온라인 작성 안내도 별도로 제공합니다.'],
        prep: '최근 스스로 계획해 끝낸 공부 한 가지를 고르고, 처음 계획과 실제로 바꾼 점을 자신의 말로 설명해 보세요.'
      },
      {
        year: 2026, kind: '고입', title: '2026학년도 하나고등학교 신입생 입학전형 요강',
        url: 'https://www.hana.hs.kr/board/bbsDetail.do?bbs_idx=59527&page=admission',
        scope: '신입학 2단계', checkedOn,
        facts: ['이 학년도에는 1단계 합격자가 자기소개서를 온라인으로 제출한 뒤 면접과 체력 검사를 치렀습니다.'],
        prep: '자기소개서에서 이야기할 수 있는 학습 경험을 하나 고르고 어떤 문제를 어떻게 해결했는지 한 문장으로 정리해 보세요.'
      }
    ]
  },
  {
    id: 'ggsh',
    name: '경기과학고등학교',
    type: 'high',
    noticeUrl: 'https://www.goesw.kr/gs-h/cm/cntnts/cntntsView.do?cntntsId=1057&mi=1313',
    majors: [],
    guides: [
      {
        year: 2027, kind: '고입', title: '2027학년도 경기과학고등학교 입학전형 요항',
        url: 'https://www.goesw.kr/dext5editordata/2026/04/20260402_151825822_26726.pdf',
        scope: '신입학 선발 절차 · 영재성검사', checkedOn,
        facts: ['중학교 수학·과학·정보를 토대로 문제를 해결하고 탐구하는 역량을 평가합니다. 2단계 영재성검사는 지필로 실시하며 학교가 기출문항을 공개합니다.'],
        prep: '학교가 공개한 영재성검사 기출문항 한 개를 풀고, 사용한 중학교 개념과 다른 풀이 방법을 설명해 보세요.'
      },
      {
        year: 2026, kind: '고입', title: '2026학년도 경기과학고등학교 입학전형 요항',
        url: 'https://www.goesw.kr/images/web/gs-h/sub/%EA%B2%BD%EA%B8%B0%EA%B3%BC%ED%95%99%EA%B3%A0_2026%20%EC%9E%85%ED%95%99%EC%A0%84%ED%98%95.pdf',
        scope: '신입학 2단계 영재성검사', checkedOn,
        facts: ['이 학년도에는 2단계 영재성검사 두 과정을 지필로 진행했습니다. 학교는 입학안내에서 기출문항을 제공합니다.'],
        prep: '기출문항 하나의 조건을 그림이나 표로 바꿔 보고, 어느 조건이 풀이의 열쇠였는지 표시해 보세요.'
      }
    ]
  },
  {
    id: 'snu',
    name: '서울대학교',
    type: 'university',
    noticeUrl: 'https://admission.snu.ac.kr/materials/guides/guides',
    majors: [
      {name: '컴퓨터공학부', track: 'stem', field: '공학'},
      {name: '기계공학부', track: 'stem', field: '공학'},
      {name: '수리과학부', track: 'stem', field: '자연'},
      {name: '국어국문학과', track: 'humanities', field: '인문'},
      {name: '경제학부', track: 'business', field: '사회'},
      {name: '경영대학', track: 'business', field: '사회'},
      {name: '간호대학', track: 'stem', field: '보건'}
    ],
    guides: [
      {
        year: 2027, kind: '수시', title: '2027학년도 대학 신입학생 수시모집 안내',
        url: 'https://admission.snu.ac.kr/materials/guides/guides?bbsidx=170741&md=v',
        pdfUrl: 'https://admission.snu.ac.kr/webdata/admission/files/2027susi.pdf',
        majorFacts: snuCourseNotes2026and2027,
        scope: '수시 서류평가 · 전공 연계 교과이수 과목', checkedOn,
        facts: ['서류평가에서는 지원한 모집단위와 관련해 어떤 과목을 이수했는지 살펴봅니다. 전공 연계 과목은 모집단위별로 안내하며 이수 여부와 지원 자격은 별개입니다.'],
        prep: '요강의 전공 연계 교과이수 과목 표에서 관심 모집단위를 찾아보고, 학교에서 개설하는 선택과목과 대조해 다음 수강 상담 때 물어볼 내용을 정하세요.'
      },
      {
        year: 2026, kind: '수시', title: '2026학년도 대학 신입학생 수시모집 안내',
        url: 'https://admission.snu.ac.kr/materials/guides/guides?bbsidx=156547&md=v',
        pdfUrl: 'https://admission.snu.ac.kr/webdata/admission/files/2026susi.pdf',
        majorFacts: snuCourseNotes2026and2027,
        scope: '수시 · 전공 연계 교과이수 과목', checkedOn,
        facts: ['전공 연계 교과이수 과목 표에는 모집단위별 핵심 권장과목과 권장과목이 구분되어 있습니다.'],
        prep: '관심 있는 모집단위의 권장 과목 표를 찾아 한 과목의 단원과 지금 학교에서 배우는 단원이 어떻게 연결되는지 확인해 보세요.'
      }
    ]
  },
  {
    id: 'yonsei',
    name: '연세대학교 서울캠퍼스',
    type: 'university',
    noticeUrl: 'https://admission.yonsei.ac.kr/seoul/admission/html/counsel/data.asp',
    majors: [
      {name: '기계공학부', track: 'stem', field: '공학'},
      {name: '전기전자공학부', track: 'stem', field: '공학'},
      {name: '수학과', track: 'stem', field: '자연'},
      {name: '국어국문학과', track: 'humanities', field: '인문'},
      {name: '경제학부', track: 'business', field: '사회'},
      {name: '경영학과', track: 'business', field: '사회'},
      {name: '간호학과', track: 'stem', field: '보건'}
    ],
    guides: [
      {
        year: 2027, kind: '수시', title: '2027학년도 신입학 수시모집요강',
        url: 'https://admission.yonsei.ac.kr/seoul/admission/html/counsel/dataView.asp?BBS_NO=3505',
        pdfUrl: 'https://admission.yonsei.ac.kr/seoul/upload/guide/20260529204109T8NZNJ.PDF',
        scope: '서울캠퍼스 수시 학생부종합 활동우수형 · 의예과 이외 모집단위', checkedOn,
        facts: ['활동우수형의 의예과 이외 모집단위에서는 제시문을 읽고 설명하는 면접을 통해 사고 과정과 의사소통 능력을 살펴봅니다.'],
        prep: '관심 분야의 짧은 글 한 편을 읽고, 글의 주장과 이를 뒷받침하는 근거를 찾아 1분 동안 말해 보세요.'
      },
      {
        year: 2026, kind: '수시', title: '2026학년도 신입생 수시모집 요강',
        url: 'https://admission.yonsei.ac.kr/seoul/admission/html/counsel/dataView.asp?BBS_NO=3366',
        pdfUrl: 'https://www2.yonsei.ac.kr/entrance/2026/susi/upload/2026_susi_plan.pdf',
        scope: '서울캠퍼스 수시 학생부종합 활동우수형 · 서류평가', checkedOn,
        facts: ['활동우수형의 1단계에서는 학교생활기록부를 통해 학업, 진로, 공동체와 관련한 역량을 종합적으로 평가했습니다.'],
        prep: '수업에서 맡았던 탐구 활동 하나를 골라 새로 배운 점과 친구에게 기여한 점을 하나씩 이야기해 보세요.'
      }
    ]
  }
]

export function guideFor(schoolId, targetYear) {
  const school = schools.find(candidate => candidate.id === schoolId) ?? null
  const year = Number(targetYear)
  if (!school || !Number.isInteger(year)) return {school, guide: null, status: 'unavailable'}
  const current = school.guides.find(guide => guide.year === year)
  if (current) return {school, guide: current, status: 'current'}
  const previous = school.guides.find(guide => guide.year === year - 1)
  return {school, guide: previous ?? null, status: previous ? 'previous' : 'unavailable'}
}
