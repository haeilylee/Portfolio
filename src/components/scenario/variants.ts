/** 시나리오 캐러셀 시안 목록 (비교: /preview/scenario). 서버·클라이언트 양쪽에서 읽는다 */
/** 글에 쓰는 시안: C (2026-12-03 결정). 밝은 톤으로 바꿨다 */
export const SCENARIO_CHOSEN = "c";

export const SCENARIO_VARIANTS = [
  {
    id: "a",
    name: "스토리형 · 진행 막대 + 화면 타이틀, 끝나면 다음 카드",
    ref: "Instagram 스토리 진행 막대 / 영화 챕터 타이틀(꺼진 화면에 시간 자막)",
    point: "카드 위 막대가 단계마다 차오르고, 단계가 바뀔 때 폰 화면이 꺼지며 '23:00 환율 폭등, 증시 급락'이 타이틀처럼 떠요. 한 시나리오가 끝나면 다음 카드로 넘어가요.",
  },
  {
    id: "b",
    name: "플레이어형 · 재생 버튼 + 챕터 막대, 가로 선반",
    ref: "YouTube 챕터 스크러버 / App Store·Apple TV 가로 선반",
    point: "폰 아래 재생·일시정지 버튼과 단계 길이만큼 나뉜 챕터 막대가 있어요. 시간(22:30·23:00…)을 누르면 그 단계부터 재생돼요. 카드 두 장이 함께 보여요.",
  },
  {
    id: "c",
    name: "스토리보드형 · 큰 폰 + 단계 목록, 탭으로 전환",
    ref: "Apple Music 가사 화면(지금 줄 강조) / Stripe 기능 소개 탭(자동 진행)",
    point: "폰을 가장 크게 보여 주고, 옆 단계 목록에서 지금 단계만 펼쳐져요. 위 탭에 시나리오 진행률이 차오르고, 끝나면 다음 탭으로 넘어가요. 카드 배경은 선택 안 된 탭 색(#f2f4f6), 시나리오 정보는 흰 카드예요.",
  },
] as const;

export type ScenarioVariant = (typeof SCENARIO_VARIANTS)[number]["id"];
