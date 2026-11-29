import Link from "next/link";
import { LIST_BY_ID, ListCurrent, VARIANTS, samples } from "./variants";

/** 리스트 넘버링 빨간색 시안 3개 한눈에 비교 */
export default function ListNumberPreview() {
  const [first] = samples();
  return (
    <div style={{ background: "#fff", minHeight: "100vh", padding: "48px 24px 160px" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 6 }}>Preview · Dev only · 상세 리스트(넘버링) 블록</div>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.05em", margin: "0 0 8px" }}>넘버링 빨간색 시안 3개</h1>
        <p style={{ fontSize: 14, color: "#666", margin: "0 0 36px", lineHeight: 1.7 }}>
          실제 글(Astra 보안 준수 기준)의 리스트로 비교해요. 시안을 누르면 다른 글의 리스트까지 본문 폭으로 보여줘요.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 28 }}>
          <div style={{ opacity: 0.55 }}>
            <Head tag="현재" name="파랑 배지 (기본)" refText="지금 사이트" />
            <ListCurrent items={first.items} />
          </div>
          {VARIANTS.map((v) => {
            const L = LIST_BY_ID[v.id];
            return (
              <Link key={v.id} href={`/preview/list-number/${v.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                <Head tag={v.id.toUpperCase()} name={v.name} refText={v.ref} />
                <L items={first.items} />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Head({ tag, name, refText }: { tag: string; name: string; refText: string }) {
  return (
    <div style={{ borderBottom: "1px solid #f0f0f0", paddingBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, fontWeight: 700, background: "#111", color: "#fff", borderRadius: 6, padding: "2px 7px" }}>{tag}</span>
        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.03em" }}>{name}</span>
      </div>
      <div style={{ fontSize: 11.5, color: "#aaa", marginTop: 6, lineHeight: 1.5 }}>ref · {refText}</div>
    </div>
  );
}
