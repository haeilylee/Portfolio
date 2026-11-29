import Link from "next/link";
import { notFound } from "next/navigation";
import { LIST_BY_ID, VARIANTS, samples, type VariantId } from "../variants";

/** 시안 하나를 상세 본문 폭(760px)에서, 여러 글의 리스트로 확인 */
export default async function ListNumberVariant({ params }: { params: Promise<{ v: string }> }) {
  const { v } = await params;
  const meta = VARIANTS.find((x) => x.id === v);
  if (!meta) notFound();
  const L = LIST_BY_ID[v as VariantId];
  return (
    <div style={{ background: "#fff", minHeight: "100vh", padding: "40px 24px 160px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 20, fontSize: 13 }}>
          <Link href="/preview/list-number" style={{ color: "#aaa" }}>← 전체 비교</Link>
          <span style={{ flex: 1 }} />
          {VARIANTS.map((x) => (
            <Link key={x.id} href={`/preview/list-number/${x.id}`}
              style={{ padding: "3px 10px", borderRadius: 99, background: x.id === v ? "#111" : "#f2f3f5", color: x.id === v ? "#fff" : "#555", fontWeight: 600 }}>
              {x.id.toUpperCase()}
            </Link>
          ))}
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.04em", margin: "0 0 4px" }}>{meta.id.toUpperCase()} · {meta.name}</h1>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 32 }}>ref · {meta.ref}</div>

        {samples().map((s) => (
          <section key={s.label} style={{ marginBottom: 48 }}>
            <div style={{ fontSize: 12, color: "#bbb" }}>{s.label}</div>
            <p style={{ fontSize: 16, lineHeight: 1.75, color: "#474c55", letterSpacing: "-0.02em", margin: "12px 0 0" }}>
              본문 문단이 이어지다가 리스트가 나오는 흐름이에요. 앞뒤 문단과 어울리는지 함께 봐 주세요. (예시 문단)
            </p>
            <L items={s.items} />
            <p style={{ fontSize: 16, lineHeight: 1.75, color: "#474c55", letterSpacing: "-0.02em", margin: 0 }}>
              리스트 다음 문단이에요. (예시 문단)
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
