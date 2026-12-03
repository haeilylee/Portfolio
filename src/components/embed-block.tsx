import { ScenarioBoard } from "@/components/scenario/carousel";

/** content.json의 인터랙션 블록({ type: "embed", name })을 컴포넌트로 바꾼다. 목록은 src/lib/embeds.ts */
export default function EmbedBlock({ name }: { name: string }) {
  // 신한투자증권 세 가지 시나리오: C 스토리보드형(2026-12-03 결정). 다른 시안 비교는 /preview/scenario
  // data-media: Project Overview "본문에서 보기"가 이 블록을 찾는 표시(src/lib/overview.ts)
  if (name === "shinhan-scenarios") return <div data-media={`embed:${name}`}><ScenarioBoard /></div>;
  return null;
}
