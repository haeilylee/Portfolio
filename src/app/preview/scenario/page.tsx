import ScenarioCarousel from "@/components/scenario/carousel";
import { SCENARIO_CHOSEN, SCENARIO_VARIANTS } from "@/components/scenario/variants";

/** 신한투자증권 · 세 가지 시나리오 캐러셀 시안 3개를 상세 본문 폭(808px)에서 비교 */
export default function ScenarioPreview() {
  const body: React.CSSProperties = { fontSize: 16, lineHeight: 1.75, color: "#474c55", letterSpacing: "-0.02em", margin: 0, wordBreak: "keep-all" };
  return (
    <div style={{ background: "#fff", minHeight: "100vh", padding: "48px 24px 200px" }}>
      <div style={{ maxWidth: 808, margin: "0 auto" }}>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 6 }}>Preview · Dev only · 신한투자증권 &quot;세가지 시나리오&quot; 인터랙션</div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.05em", margin: "0 0 8px" }}>시나리오 카드 캐러셀 시안 3개</h1>
        <p style={{ fontSize: 14, color: "#666", margin: "0 0 12px", lineHeight: 1.7 }}>
          비상 계엄 · 미국 대선 · 금리 발표를 각각 카드로 나눠 캐러셀로 묶었어요. 단계(시간)가 바뀌는 순간이 &apos;재생&apos;처럼 느껴지도록 세 가지 방식으로 만들었고, 폰 화면은 이전(한 배경에 세 대)보다 크게 보여요.
        </p>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          {SCENARIO_VARIANTS.map((v) => (
            <a key={v.id} href={`#${v.id}`} style={{ padding: "3px 10px", borderRadius: 99, background: "#f2f3f5", color: "#555", fontWeight: 600, fontSize: 13, textDecoration: "none" }}>
              {v.id.toUpperCase()}
            </a>
          ))}
        </div>

        {SCENARIO_VARIANTS.map((v) => (
          <section key={v.id} id={v.id} style={{ marginTop: 88, scrollMarginTop: 24 }}>
            <div style={{ borderBottom: "1px solid #f0f0f0", paddingBottom: 12, marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, background: "#111", color: "#fff", borderRadius: 6, padding: "2px 7px" }}>{v.id.toUpperCase()}</span>
                <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.03em" }}>{v.name}</span>
                {v.id === SCENARIO_CHOSEN && <span style={{ fontSize: 11, fontWeight: 700, color: "#3182f6", background: "#e8f3ff", borderRadius: 6, padding: "2px 7px" }}>글에 적용 중</span>}
              </div>
              <p style={{ fontSize: 13.5, color: "#555", margin: "10px 0 0", lineHeight: 1.65 }}>{v.point}</p>
              <div style={{ fontSize: 11.5, color: "#aaa", marginTop: 6, lineHeight: 1.5 }}>ref · {v.ref}</div>
            </div>
            <p style={body}>이제 이 세가지 시나리오를 소개할게요.</p>
            <ScenarioCarousel variant={v.id} />
            <p style={body}>다음 문단이 이어지는 자리예요. (예시 문단)</p>
          </section>
        ))}
      </div>
    </div>
  );
}
