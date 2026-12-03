import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectDetail from "@/components/project-detail";
import { OVERVIEW_CHOSEN, OVERVIEW_POPOVER_REF, OVERVIEW_VARIANTS } from "@/components/overview-variants";
import { stripTitleBreaks } from "@/lib/format-title";
import { getProjectBySlug, projects } from "@/lib/projects";

/**
 * Project Overview 시안 비교(개발 환경 전용). 실제 상세 화면에 시안 하나를 끼워서 보여 준다.
 * /preview/overview/{a,b,c}?p=<slug>
 */
export default async function OverviewPreview({
  params,
  searchParams,
}: {
  params: Promise<{ v: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { v } = await params;
  const sp = await searchParams;
  const meta = OVERVIEW_VARIANTS.find((x) => x.id === v);
  if (!meta) notFound();
  const withOverview = projects.filter((p) => p.overview);
  const slug = typeof sp.p === "string" ? sp.p : undefined;
  const project = (slug && getProjectBySlug(slug)) || withOverview.find((p) => p.slug === "shinhan-investment") || withOverview[0];
  if (!project) notFound();

  const chip = (on: boolean): React.CSSProperties => ({
    padding: "4px 11px",
    borderRadius: 99,
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    textDecoration: "none",
    background: on ? "#191f28" : "#fff",
    color: on ? "#fff" : "#4e5968",
    border: on ? "1px solid #191f28" : "1px solid #e5e8eb",
    whiteSpace: "nowrap",
  });

  return (
    <>
      <div style={{ background: "#f7f8fa", borderBottom: "1px solid #eef0f3" }}>
        <div style={{ maxWidth: 808, margin: "0 auto", padding: "20px 24px 18px" }}>
          <div style={{ fontSize: 12, color: "#aaa", marginBottom: 10 }}>Preview · Dev only · Project Overview 시안 3개 (표지 바로 아래)</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {OVERVIEW_VARIANTS.map((x) => (
              <Link key={x.id} href={`/preview/overview/${x.id}?p=${project.slug}`} style={chip(x.id === meta.id)}>
                {x.id.toUpperCase()} · {x.name}
              </Link>
            ))}
          </div>
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.03em", color: "#111" }}>
              {meta.id.toUpperCase()} · {meta.name}
            </span>
            {meta.id === OVERVIEW_CHOSEN && (
              <span style={{ fontSize: 11, fontWeight: 700, color: "#3182f6", background: "#e8f3ff", borderRadius: 6, padding: "2px 7px" }}>지금 상세에 적용 중</span>
            )}
          </div>
          <p style={{ fontSize: 13.5, color: "#555", margin: "6px 0 0", lineHeight: 1.65, letterSpacing: "-0.02em" }}>{meta.point}</p>
          <div style={{ fontSize: 11.5, color: "#999", marginTop: 6, lineHeight: 1.6 }}>
            ref · {meta.ref}
            <br />
            팝오버(세 시안 공통) ref · {OVERVIEW_POPOVER_REF}
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#999", marginRight: 2 }}>프로젝트</span>
            {withOverview.map((p) => (
              <Link key={p.slug} href={`/preview/overview/${meta.id}?p=${p.slug}`} style={chip(p.slug === project.slug)}>
                {stripTitleBreaks(p.title).slice(0, 18)}
                {stripTitleBreaks(p.title).length > 18 ? "…" : ""}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <ProjectDetail project={project} ovVariant={meta.id} />
    </>
  );
}
