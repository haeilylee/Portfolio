# Product Designer 사이트 (`design` → haeilydesign-portfolio)

- 디자인 개편 요청은 이 사이트를 기준으로 한다(2026-11-26 사용자 지정).
- `main`과 같은 코드에서 아래만 다르다.
  - 홈: `src/app/page.tsx` → `src/app/_pd/sketch-home.tsx` (캐릭터·소개 스크롤 인터랙션 + 시리즈별 목록, 상단 내비 숨김)
  - 상위 분류 이름: AI Workflow / Product Design (키는 `knowledge-systems` / `design-systems` 그대로)
  - 소분류: Component Registry / PRD Automation
  - 소개·직함(Product Designer · PD), 프로젝트(Astra, 신한투자 등)는 `content.json`
  - 홈 소개 문구는 `content.json`의 `hero.bio`(Admin 소개 입력란)를 읽는다. **빈 줄 = 문단 구분, 줄바꿈 = 문단 안 줄바꿈.** 첫 문단은 등장 시 자동으로, 두 번째 문단은 스크롤에 맞춰 글자별로 진해진다
  - 현재 소개(2026-11-27): "AI의 가능성이 확장되는 만큼, / 디자이너의 무대도 넓어진다고 믿습니다." + "기술과 비즈니스의 경계를 유연하게 넘나들며, / 통신 서비스의 AI Agent 경험을 설계하고 있습니다."
- **이미지 규격**: 홈 목록 썸네일(`thumbnail`)은 121×140px 세로형(모바일 96×112)으로 가운데가 잘려 보인다. 권장 726×840(6:7). 상세 히어로(`heroThumbnail`)는 760×380px(2:1). 권장 1520×760, 비우면 썸네일을 쓴다. Admin 미리보기도 이 비율로 자른다.
- **상세에 핵심 인사이트(인용) 줄을 넣지 않는다**(2026-11-29 사용자 지정). `src/components/project-detail.tsx`에서 뺐고, `insight`·`insightHighlights` 데이터와 Admin 입력란은 그대로 둔다(TW 사이트는 계속 노출).
- **리스트 블록 번호 색은 옵션이다**(2026-11-29, 시안 A 채택). 기본은 파랑 배지(`#2c5cff`). Admin 리스트 블록의 "번호 색"에서 빨강을 고르면 `tone: "red"` → 빨강 배지(`#f04452`) + 카드 배경도 회색 대신 빨강 5% 불투명도(`rgba(240, 68, 82, 0.05)`). 시안 비교: `/preview/list-number`.
- **리스트 블록 모양도 옵션이다**(2026-12-01). Admin 리스트 블록의 "모양"에서 "제목 아래 내용"을 고르면 `layout: "stacked"` → 항목마다 회색 카드(`#f5f6f8`, 빨강이면 5% 틴트, 테두리 없음) 안에 번호 배지 + 굵은 제목 줄 + 그 아래 설명. 비우면 기존 카드형(제목·내용 한 줄).
- **상세에서 홈으로 돌아가는 링크**("← Projects", 상단 "Hakyeong Lee", 시리즈 이름)는 `ListLink`(`src/components/list-link.tsx`)로 홈에 간다(2026-11-29 사용자 지정). 클릭 시 sessionStorage 표시 → 홈(`sketch-home.tsx`)이 첫 프레임부터 인트로·등장 애니메이션 없이 캐릭터가 상단에 작게 붙은 목록 화면을 그리고 그 위치로 스크롤한다(`scroll={false}`). 해시(`/#list`) 방식은 화면이 끊겨 보여서 쓰지 않는다.
- 홈 목록 설명(`outcomes[0]`)의 `<br>`은 줄바꿈으로 보인다. 본문 글자색 `#424242`(기존 #666에서 20%씩 두 번 진하게, 2026-11-30). **`※`로 시작하는 줄은 주석 스타일**: 위 여백 5px, 이탤릭, 불투명도 65%, 글자색은 기존 #666 유지(2026-11-30 사용자 지정, `sketch-home.tsx`의 `renderDesc`).
- 상세(`/projects/[slug]`)는 기존 글 형식 그대로 둔다(2026-11-26 사용자 지정). 새 상세 인터랙션은 `/preview`에서 따로 검토한다.
- 시안 보관: `src/app/preview/home`(홈), `src/app/preview/dark`·`light`(상세 플레이어), 공통 `src/app/preview/_shared`
- 참고: 2026-11-23 `design` 브랜치에서 했던 작업(Featured 캐러셀 제거, "다른 프로젝트 보러가기" 목록, `ai-workflow`/`product-design` 키 변경, 새 bio)은 2026-11-27 정리 때 11-26 배포본 기준으로 덮었다. 다시 쓰려면 커밋 `3c3e5bb`에서 가져온다.
