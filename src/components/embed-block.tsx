import ScenarioShowcase from "@/components/scenario-showcase";

/** content.json의 인터랙션 블록({ type: "embed", name })을 컴포넌트로 바꾼다. 목록은 src/lib/embeds.ts */
export default function EmbedBlock({ name }: { name: string }) {
  if (name === "shinhan-scenarios") return <ScenarioShowcase />;
  return null;
}
