/** Project Overview 시안 목록(비교: /preview/overview/{a,b,c}). 서버·클라이언트 양쪽에서 읽는다 */

export type OverviewVariant = "a" | "b" | "c";

/** 상세(/projects/*)에 쓰는 시안: C 썸네일 목록(2026-12-03 사용자 결정) */
export const OVERVIEW_CHOSEN: OverviewVariant = "c";

/** 세 시안 공통: 성과를 누르면 연결한 본문 자료(이미지·GIF·프로토타입)가 팝오버로 뜬다 */
export const OVERVIEW_POPOVER_REF = "Apple 제품 페이지의 '+' 버튼 → 자세히 보기 모달";

export const OVERVIEW_VARIANTS: readonly { id: OverviewVariant; name: string; ref: string; point: string }[] = [
  {
    id: "a",
    name: "카드 2열 · 아래에 보기 버튼",
    ref: "Stripe 고객 사례 페이지의 성과 요약 카드 / 토스 앱 회색 카드",
    point: "성과마다 회색 카드 한 장. 카드 아래 버튼이 무엇이 열리는지 알려 줘요. 프로토타입만 파란 버튼(▶ 프로토타입 보기)이라 바로 눈에 띄어요.",
  },
  {
    id: "b",
    name: "번호 목록 · 오른쪽 보기 버튼",
    ref: "이력서 성과 줄(번호 · 굵은 성과 · 근거) / 토스 설정 목록(행 + 오른쪽 액션)",
    point: "가장 단순한 형태. 01·02 번호 줄에 성과를 적고, 오른쪽 끝에 보기 버튼을 둬요. 프로토타입 버튼만 파란색이에요.",
  },
  {
    id: "c",
    name: "썸네일 목록 · 재생 배지",
    ref: "YouTube 영상 목록(썸네일 + ▶) / App Store 미리보기 영상",
    point: "성과 왼쪽에 연결된 화면의 작은 썸네일을 보여 줘요. 프로토타입·GIF는 썸네일에 ▶ 배지가 있어 눌러서 볼 수 있다는 게 바로 보여요.",
  },
];
