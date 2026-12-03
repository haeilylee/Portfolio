/**
 * 코드로 만든 인터랙션 블록 목록(content.json의 { "type": "embed", "name": ... }).
 * Admin "인터랙션" 블록의 선택지이고, 실제 컴포넌트 연결은 src/components/embed-block.tsx.
 */
export const EMBEDS = [
  {
    name: "shinhan-scenarios",
    label: "신한투자증권 · 세 가지 시나리오 프로토타입",
    /** 자막·액팅을 고치는 곳 */
    source: "src/data/shinhan-scenarios.ts",
    /** Project Overview 썸네일(첫 시나리오 첫 화면) */
    thumb: "/images/shinhan-investment/scenarios/726.webp",
  },
] as const;

export type EmbedName = (typeof EMBEDS)[number]["name"];
