import content from "@/data/content.json";

/**
 * 리스트(넘버링) 블록 빨간색 시안 — 개발 환경 전용 (/preview/list-number)
 * 실제 글의 리스트 블록을 그대로 가져와 본문 폭(760px) 안에서 비교한다.
 */
export const RED = "#f04452"; // 토스 레드
export const RED_SOFT = "#fff1f2";

type Item = { title?: string; content: string };

export const VARIANTS = [
  { id: "a", name: "빨간 배지 · 회색 카드 유지", ref: "현재 사이트 리스트 구조 그대로 색만 교체 (toss.tech 본문 카드형 목록)" },
  { id: "b", name: "빨간 숫자 01 · 카드 없이 구분선", ref: "toss.tech 아티클의 번호 목록 / Stripe Docs 단계 목록 — 굵은 두 자리 숫자 + 헤어라인" },
  { id: "c", name: "빨간 원형 숫자 · 연한 빨강 카드", ref: "토스증권 단계 안내 / Notion 콜아웃 — 원형 테두리 숫자 + 틴트 배경" },
] as const;
export type VariantId = (typeof VARIANTS)[number]["id"];

/** 샘플: 제목 있는 리스트 2개 + 제목 없는 리스트 1개 */
export function samples() {
  const pick = (slug: string, sectionTitle: string) => {
    const p = content.projects.find((x) => x.slug === slug);
    const s = p?.sections?.find((x) => x.title.startsWith(sectionTitle));
    const b = s?.blocks.find((x) => x.type === "list") as { items: Item[] } | undefined;
    return { label: `${slug} · ${s?.title ?? ""}`, items: b?.items ?? [] };
  };
  return [
    pick("aiagent", "통신 생활을"),
    pick("ai-requirements", "두번째 시도"),
    pick("sdui", "디자인 시스템을 Type부터"),
  ];
}

const body: React.CSSProperties = { fontSize: "16px", lineHeight: 1.75, letterSpacing: "-0.02em", color: "#474c55", wordBreak: "keep-all" };

function Text({ item }: { item: Item }) {
  return (
    <>
      {item.title && <strong style={{ color: "#111", fontWeight: 700 }}>{item.title}</strong>}
      {item.title ? " " : ""}
      {item.content}
    </>
  );
}

/** 현재 (비교용) */
export function ListCurrent({ items }: { items: Item[] }) {
  return (
    <ol style={{ listStyle: "none", padding: 0, margin: "28px 0", display: "flex", flexDirection: "column", gap: "10px" }}>
      {items.map((item, i) => (
        <li key={i} style={{ ...body, position: "relative", padding: "14px 16px 14px 50px", background: "#f5f6f8", borderRadius: "12px" }}>
          <span style={{ position: "absolute", left: 14, top: 14, width: 22, height: 22, borderRadius: 7, background: "#2c5cff", color: "#fff", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
          <Text item={item} />
        </li>
      ))}
    </ol>
  );
}

/** A — 구조 그대로, 배지만 빨강 */
export function ListA({ items }: { items: Item[] }) {
  return (
    <ol style={{ listStyle: "none", padding: 0, margin: "28px 0", display: "flex", flexDirection: "column", gap: "10px" }}>
      {items.map((item, i) => (
        <li key={i} style={{ ...body, position: "relative", padding: "14px 16px 14px 50px", background: "#f5f6f8", borderRadius: "12px" }}>
          <span style={{ position: "absolute", left: 14, top: 15, width: 22, height: 22, borderRadius: 7, background: RED, color: "#fff", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
          <Text item={item} />
        </li>
      ))}
    </ol>
  );
}

/** B — 카드 없이, 빨간 두 자리 숫자 + 헤어라인 */
export function ListB({ items }: { items: Item[] }) {
  return (
    <ol style={{ listStyle: "none", padding: 0, margin: "28px 0", borderTop: "1px solid #eceef0" }}>
      {items.map((item, i) => (
        <li key={i} style={{ ...body, display: "grid", gridTemplateColumns: "44px 1fr", alignItems: "baseline", padding: "16px 0", borderBottom: "1px solid #eceef0" }}>
          <span style={{ color: RED, fontSize: 15, fontWeight: 800, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.01em", fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>
            {item.title && <strong style={{ display: "block", color: "#111", fontWeight: 700, marginBottom: 2 }}>{item.title}</strong>}
            {item.content}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** C — 연한 빨강 카드 + 원형 테두리 숫자 */
export function ListC({ items }: { items: Item[] }) {
  return (
    <ol style={{ listStyle: "none", padding: "8px 20px", margin: "28px 0", background: RED_SOFT, borderRadius: "14px" }}>
      {items.map((item, i) => (
        <li key={i} style={{ ...body, display: "flex", gap: 14, padding: "12px 0", borderTop: i ? "1px solid rgba(240,68,82,.12)" : "none" }}>
          <span style={{ flex: "none", marginTop: 3, width: 22, height: 22, borderRadius: "50%", border: `1.5px solid ${RED}`, color: RED, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
          <span><Text item={item} /></span>
        </li>
      ))}
    </ol>
  );
}

export const LIST_BY_ID = { a: ListA, b: ListB, c: ListC } as const;
