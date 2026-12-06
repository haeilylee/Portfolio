"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CollectionChips from "@/components/collection-chips";
import { COLLECTIONS, isCollectionId } from "@/lib/collections";
import { EMBEDS } from "@/lib/embeds";
import { locateMedia, sortByArticle } from "@/lib/overview";

const PASS = "hakyeong2026";

type Tool = { name: string; desc: string };
type BlockType = "text" | "image" | "code" | "callout" | "list" | "table" | "spacer" | "divider" | "step" | "embed";
type Block = {
  type: BlockType;
  content?: string;
  src?: string; alt?: string; caption?: string;
  code?: string; lang?: string; filename?: string;
  label?: string;
  items?: { title?: string; content: string }[];
  /** 리스트 번호 색. 없으면 기본(파랑) */
  tone?: "red" | "orange";
  /** 리스트 모양. 없으면 카드형, "stacked"면 제목 아래 내용 */
  layout?: "stacked";
  rows?: { term: string; desc: string }[];
  height?: number;
  step?: string; title?: string; tag?: string; tagColor?: string;
  /** 인터랙션 블록 이름(src/lib/embeds.ts) */
  name?: string;
};
type Section = { id: string; title: string; group?: string; subgroup?: string; kind?: "next"; nextSlug?: string; blocks: Block[] };
type Project = {
  slug: string; title: string; category: string; catClass: string;
  /** 상위 분류(시리즈). 미지정이면 없음 */
  collection?: string;
  date: string; tags: string[];
  thumbnail?: string; heroThumbnail?: string;
  outcomes: string[]; tools: Tool[]; insight: string;
  insightHighlights: string[];
  codeSnippet?: { filename?: string; lang?: string; code?: string };
  sections?: Section[];
  /** 목차 첫 항목(상단 요약 영역) 이름. 비우면 Overview */
  overviewLabel?: string;
  /** 상세 표지 바로 아래 Project Overview: 한 줄 요약 + 주요 성과(누르면 본문 자료 팝오버, src/lib/overview.ts). 홈 목록 outcomes와 별개 */
  overview?: { summary: string; results: { title: string; desc: string; media?: string }[] };
  github_url: string; download_url: string;
};
type Hero = { name: string; role: string; bio: string; github: string; linkedin: string };
type Content = { hero: Hero; projects: Project[] };
type Target = {
  branch: string;
  site: { domain: string; label: string } | null;
  /** 커밋 안 된 content.json·이미지 변경 */
  dirty?: boolean;
  /** push 안 된 커밋 수 */
  ahead?: number;
};

const BLOCK_META: Record<BlockType, { label: string; color: string }> = {
  text: { label: "텍스트", color: "#8b95a1" },
  image: { label: "이미지", color: "#0d7a4e" },
  callout: { label: "콜아웃", color: "#1a3fd0" },
  list: { label: "리스트", color: "#0d7a4e" },
  table: { label: "정의 표", color: "#7c3aed" },
  step: { label: "스텝", color: "#c76a12" },
  code: { label: "코드", color: "#4e5968" },
  spacer: { label: "여백", color: "#b0b8c1" },
  divider: { label: "구분선", color: "#b0b8c1" },
  embed: { label: "인터랙션", color: "#d6336c" },
};
const BLOCK_ORDER: BlockType[] = ["text", "image", "callout", "list", "table", "step", "code", "spacer", "divider", "embed"];

const plain = (t: string) => t.replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();

function newBlock(type: BlockType): Block {
  switch (type) {
    case "text": return { type, content: "" };
    case "image": return { type, src: "", alt: "", caption: "" };
    case "callout": return { type, label: "", content: "" };
    case "list": return { type, items: [{ title: "", content: "" }] };
    case "table": return { type, rows: [{ term: "", desc: "" }] };
    case "spacer": return { type, height: 20 };
    case "divider": return { type };
    case "step": return { type, step: "", title: "", tag: "", tagColor: "gray", content: "" };
    case "embed": return { type, name: EMBEDS[0].name };
    default: return { type: "code", code: "", lang: "", filename: "" };
  }
}

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

async function upload(file: File, slug: string): Promise<string | undefined> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("slug", slug);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json();
  return data.src;
}

/* ───────────────────────────── 작은 UI 조각 ───────────────────────────── */

function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="ad-field">
      <label className="ad-label">{label}</label>
      {children}
      {hint && <div className="ad-hint">{hint}</div>}
    </div>
  );
}

function Card({ id, title, desc, right, children }: { id?: string; title: string; desc?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="ad-card">
      <header className="ad-card-head">
        <div>
          <h2>{title}</h2>
          {desc && <p>{desc}</p>}
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

function IconBtn({ children, title, onClick, disabled, danger }: { children: React.ReactNode; title: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" className={`ad-icon${danger ? " danger" : ""}`} title={title} aria-label={title} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function MoveBtns({ i, n, onMove }: { i: number; n: number; onMove: (dir: -1 | 1) => void }) {
  return (
    <span className="ad-move">
      <IconBtn title="위로" onClick={() => onMove(-1)} disabled={i === 0}>↑</IconBtn>
      <IconBtn title="아래로" onClick={() => onMove(1)} disabled={i === n - 1}>↓</IconBtn>
    </span>
  );
}

/** 이미지 경로 입력 + 업로드 + 실제 화면 비율 미리보기 */
function ImageField({ label, spec, ratio, value, slug, onChange, previewWidth }: {
  label: string; spec?: React.ReactNode; ratio: string; value?: string; slug: string; onChange: (v: string) => void; previewWidth?: number;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Field label={label} hint={spec}>
      <div className="ad-row">
        <input className="ad-input" value={value ?? ""} placeholder="/images/프로젝트/파일명.png" onChange={(e) => onChange(e.target.value)} />
        <label className="ad-btn ghost sm" style={{ whiteSpace: "nowrap" }}>
          {busy ? "올리는 중…" : "파일 선택"}
          <input type="file" accept="image/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            const src = await upload(file, slug);
            setBusy(false);
            if (src) onChange(src);
            e.target.value = "";
          }} />
        </label>
      </div>
      <div className="ad-imgprev" style={{ aspectRatio: ratio, width: previewWidth ?? "100%" }}>
        {value
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={value} alt="" />
          : <span>이미지 없음</span>}
      </div>
    </Field>
  );
}

/* ───────────────────────────── 페이지 ───────────────────────────── */

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [content, setContent] = useState<Content | null>(null);
  const [saved, setSaved] = useState<string>(""); // 마지막으로 파일에 쓴 JSON
  const [tab, setTab] = useState<string>("hero");
  const [busy, setBusy] = useState<"" | "save" | "deploy">("");
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDeploy, setConfirmDeploy] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({}); // 섹션 펼침 상태 `${slug}:${si}`
  // 지금 편집 중인 사이트 = 체크아웃된 브랜치 (main → haeilylee, design → haeilydesign)
  const [target, setTarget] = useState<Target | null>(null);

  const refreshTarget = useCallback(() => {
    fetch("/api/admin/deploy").then((r) => r.json()).then(setTarget).catch(() => {});
  }, []);
  useEffect(refreshTarget, [refreshTarget]);

  useEffect(() => {
    if (sessionStorage.getItem("admin_auth") === "1") setAuthed(true);
  }, []);

  useEffect(() => {
    if (!authed) return;
    fetch("/api/admin/load", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => { setContent(data); setSaved(JSON.stringify(data)); })
      .catch(() => {
        import("@/data/content.json").then((m) => {
          const data = JSON.parse(JSON.stringify(m.default));
          setContent(data); setSaved(JSON.stringify(data));
        });
      });
  }, [authed]);

  const dirty = !!content && JSON.stringify(content) !== saved;

  // 저장 안 한 채 나가면 경고
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), ok ? 3500 : 8000);
  };

  const save = useCallback(async () => {
    if (!content) return false;
    setBusy("save");
    try {
      const res = await fetch("/api/admin/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "저장 실패");
      setSaved(JSON.stringify(content));
      showToast(true, "로컬에 저장했어요. 미리보기에 바로 반영돼요 (운영은 그대로).");
      refreshTarget();
      return true;
    } catch (e) {
      showToast(false, (e as Error).message);
      return false;
    } finally {
      setBusy("");
    }
  }, [content, refreshTarget]);

  async function deploy() {
    setConfirmDeploy(false);
    if (dirty && !(await save())) return;
    setBusy("deploy");
    try {
      const res = await fetch("/api/admin/deploy", { method: "POST" });
      const data = await res.json();
      showToast(!!data.ok, data.message ?? data.error);
    } catch (e) {
      showToast(false, (e as Error).message);
    } finally {
      setBusy("");
      refreshTarget();
    }
  }

  // ⌘S / Ctrl+S = 로컬 저장
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveRef.current(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  function login() {
    if (pw === PASS) { sessionStorage.setItem("admin_auth", "1"); setAuthed(true); }
    else setLoginErr("비밀번호가 틀렸어요.");
  }

  /* ── 데이터 갱신 ── */
  function setHero(field: keyof Hero, val: string) {
    setContent((c) => c ? { ...c, hero: { ...c.hero, [field]: val } } : c);
  }
  function patchProject(slug: string, patch: (p: Project) => Partial<Project>) {
    setContent((c) => c ? { ...c, projects: c.projects.map((p) => p.slug === slug ? { ...p, ...patch(p) } : p) } : c);
  }
  function setProject(slug: string, field: keyof Project, val: unknown) {
    patchProject(slug, () => ({ [field]: val }) as Partial<Project>);
  }
  function setSections(slug: string, fn: (s: Section[]) => Section[]) {
    patchProject(slug, (p) => ({ sections: fn(p.sections ?? []) }));
  }
  function setSection(slug: string, si: number, fn: (s: Section) => Section) {
    setSections(slug, (ss) => ss.map((s, i) => (i === si ? fn(s) : s)));
  }
  function setBlock(slug: string, si: number, bi: number, patch: Partial<Block>) {
    setSection(slug, si, (s) => ({ ...s, blocks: s.blocks.map((b, j) => (j === bi ? { ...b, ...patch } : b)) }));
  }
  function sectionId(title: string, si: number) {
    return title.toLowerCase().replace(/[\s/]+/g, "-").replace(/[^a-z0-9-가-힣]/g, "") || `section-${si}`;
  }

  const activeProject = content?.projects.find((p) => p.slug === tab);

  const sideGroups = useMemo(() => {
    if (!content) return [];
    const groups = COLLECTIONS.map((c) => ({ title: c.title, color: c.color, items: content.projects.filter((p) => p.collection === c.id) }));
    const rest = content.projects.filter((p) => !isCollectionId(p.collection));
    if (rest.length) groups.push({ title: "미분류", color: "#8b95a1", items: rest });
    return groups;
  }, [content]);

  /* ───────────── 로그인 ───────────── */
  if (!authed) return (
    <div className="ad-root ad-center">
      <AdminStyles />
      <div className="ad-login">
        <div className="ad-login-title">Admin</div>
        <div className="ad-login-sub">포트폴리오 콘텐츠 편집</div>
        <input className="ad-input" type="password" value={pw} autoFocus
          onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} placeholder="비밀번호" />
        {loginErr && <div className="ad-err">{loginErr}</div>}
        <button className="ad-btn dark full" onClick={login}>로그인</button>
      </div>
    </div>
  );

  if (!content) return <div className="ad-root ad-center"><AdminStyles />불러오는 중…</div>;

  const live = target?.site;
  const pending = (target?.dirty ? 1 : 0) + (target?.ahead ?? 0) > 0;

  return (
    <div className="ad-root">
      <AdminStyles />

      {/* ── 상단 바 ── */}
      <div className="ad-top">
        <div className="ad-brand">Admin</div>
        {target && (
          <a className="ad-site" href={live ? `https://${live.domain}` : undefined} target="_blank" rel="noreferrer"
            style={{ background: live ? (target.branch === "design" ? "#7031d4" : "#2d5cd8") : "#b91c1c" }}>
            {live ? `${live.label} · ${target.branch}` : `${target.branch} — 연결된 사이트 없음`}
            {live && <span className="ad-site-dom">{live.domain} ↗</span>}
          </a>
        )}
        <div className="ad-status">
          {dirty
            ? <><i className="dot amber" />저장 안 된 변경</>
            : pending
              ? <><i className="dot blue" />저장됨 · 아직 배포 전</>
              : <><i className="dot green" />운영과 같음</>}
        </div>
        <a className="ad-btn ghost-dark" href={activeProject ? `/projects/${activeProject.slug}` : "/"} target="_blank" rel="noreferrer">
          로컬 미리보기 ↗
        </a>
        <button className="ad-btn light" onClick={save} disabled={!dirty || !!busy}>
          {busy === "save" ? "저장 중…" : "저장"} <kbd>⌘S</kbd>
        </button>
        <button className="ad-btn primary" onClick={() => setConfirmDeploy(true)} disabled={!live || !!busy || (!dirty && !pending)}>
          {busy === "deploy" ? "배포 중…" : "배포"}
        </button>
      </div>

      <div className="ad-body">
        {/* ── 사이드바 ── */}
        <aside className="ad-side">
          <button className={`ad-side-item${tab === "hero" ? " on" : ""}`} onClick={() => setTab("hero")}>
            <span className="ad-side-title">홈 소개</span>
            <span className="ad-side-meta">이름 · 직함 · 소개 문구</span>
          </button>
          {sideGroups.map((g) => (
            <div key={g.title} className="ad-side-group">
              <div className="ad-side-cap"><i style={{ background: g.color }} />{g.title}</div>
              {g.items.map((p) => (
                <div key={p.slug}>
                  <button className={`ad-side-item${tab === p.slug ? " on" : ""}`} onClick={() => { setTab(p.slug); window.scrollTo({ top: 0 }); }}>
                    <span className="ad-side-title">{plain(p.title) || "(제목 없음)"}</span>
                    <span className="ad-side-meta">{p.category} · 섹션 {(p.sections ?? []).length}</span>
                  </button>
                  {tab === p.slug && (
                    <nav className="ad-outline">
                      {[["basic", "기본 정보"], ["images", "이미지"], ["overview", "Project Overview"], ["home", "홈 목록"], ["top", "상세 상단"]].map(([id, t]) => (
                        <a key={id} href={`#${id}`}>{t}</a>
                      ))}
                      <a href="#sections">본문</a>
                      {(p.sections ?? []).map((s, si) => (
                        <a key={si} href={`#sec-${si}`} className="sub" onClick={() => setOpen((o) => ({ ...o, [`${p.slug}:${si}`]: true }))}>
                          {s.group && (si === 0 || p.sections![si - 1].group !== s.group) && <em>{s.group}</em>}
                          <span>{s.kind === "next" ? "→ " : ""}{s.title}</span>
                        </a>
                      ))}
                      <a href="#etc">링크 · 코드</a>
                    </nav>
                  )}
                </div>
              ))}
            </div>
          ))}
        </aside>

        {/* ── 편집 영역 ── */}
        <main className="ad-main">
          {tab === "hero" && (
            <Card title="홈 소개" desc="홈 첫 화면 캐릭터 아래에 나오는 소개예요.">
              <div className="ad-grid2">
                <Field label="이름"><input className="ad-input" value={content.hero.name} onChange={(e) => setHero("name", e.target.value)} /></Field>
                <Field label="직함"><input className="ad-input" value={content.hero.role} onChange={(e) => setHero("role", e.target.value)} /></Field>
              </div>
              <Field label="소개 문구" hint="빈 줄 = 문단 구분, 줄바꿈 = 문단 안 줄바꿈. 첫 문단은 자동으로, 두 번째 문단은 스크롤에 맞춰 진해져요.">
                <textarea className="ad-input" rows={6} value={content.hero.bio} onChange={(e) => setHero("bio", e.target.value)} />
              </Field>
              <div className="ad-grid2">
                <Field label="GitHub URL"><input className="ad-input" value={content.hero.github} onChange={(e) => setHero("github", e.target.value)} /></Field>
                <Field label="LinkedIn URL"><input className="ad-input" value={content.hero.linkedin} onChange={(e) => setHero("linkedin", e.target.value)} /></Field>
              </div>
            </Card>
          )}

          {activeProject && (() => {
            const p = activeProject;
            const slug = p.slug;
            const secs = p.sections ?? [];
            const allOpen = secs.length > 0 && secs.every((_, si) => open[`${slug}:${si}`]);
            return (
              <>
                <div className="ad-pagehead">
                  <div className="ad-eyebrow">{p.category} · {p.date} · /{slug}</div>
                  <h1>{plain(p.title)}</h1>
                </div>

                <Card id="basic" title="기본 정보">
                  <Field label="제목" hint={<>줄바꿈은 <code>&lt;br&gt;</code>로 넣어요.</>}>
                    <input className="ad-input strong" value={p.title} onChange={(e) => setProject(slug, "title", e.target.value)} />
                  </Field>
                  <Field label="시리즈 (상위 분류)">
                    <CollectionChips
                      value={isCollectionId(p.collection) ? p.collection : undefined}
                      onChange={(next) => setProject(slug, "collection", next)}
                    />
                  </Field>
                  <div className="ad-grid2">
                    <Field label="소분류 레이블" hint="예: AI Agent UX, Component Registry">
                      <input className="ad-input" value={p.category} onChange={(e) => setProject(slug, "category", e.target.value)} />
                    </Field>
                    <Field label="기간" hint="예: 2026/02 → 03">
                      <input className="ad-input" value={p.date} onChange={(e) => setProject(slug, "date", e.target.value)} />
                    </Field>
                  </div>
                  <Field label="Skills used" hint="쉼표로 구분">
                    <input className="ad-input" value={p.tags.join(", ")}
                      onChange={(e) => setProject(slug, "tags", e.target.value.split(",").map((t) => t.trim()).filter(Boolean))} />
                  </Field>
                </Card>

                <Card id="images" title="이미지" desc="미리보기는 실제 사이트에 보이는 비율로 잘라서 보여줘요.">
                  <div className="ad-imggrid">
                    <ImageField label="목록 썸네일 (홈)" ratio="121 / 140" previewWidth={150} slug={slug} value={p.thumbnail}
                      spec={<>홈 목록에서 121×140px(세로형) · 권장 <b>726×840</b> (6:7)</>}
                      onChange={(v) => setProject(slug, "thumbnail", v)} />
                    <ImageField label="상세 히어로" ratio="2 / 1" slug={slug} value={p.heroThumbnail}
                      spec={<>상세 상단에서 760×380px · 권장 <b>1520×760</b> (2:1). 비우면 목록 썸네일을 써요.</>}
                      onChange={(v) => setProject(slug, "heroThumbnail", v)} />
                  </div>
                </Card>

                <Card id="overview" title="Project Overview" desc="상세 표지(히어로) 바로 아래에 나와요. 소개·본문(스토리텔링)과 별개로, 채용 담당자가 역량을 빠르게 볼 수 있게 한 줄 요약과 주요 성과를 적어요. 홈 목록 성과와는 따로예요.">
                  {(() => {
                    const ov: NonNullable<Project["overview"]> = p.overview ?? { summary: "", results: [] };
                    const setOv = (patch: Partial<typeof ov>) => setProject(slug, "overview", { ...ov, ...patch });
                    // 순서는 연결한 자료가 본문에 나오는 순서로 자동으로 맞춘다(위에 있는 게 1번, 2026-12-03 사용자 지정)
                    const setRes = (i: number, patch: Partial<(typeof ov.results)[number]>) =>
                      setOv({ results: sortByArticle(secs, ov.results.map((r, j) => (j === i ? { ...r, ...patch } : r))) });
                    const bodySecs = secs.filter((s) => s.kind !== "next");
                    const fileName = (src: string) => src.split("/").pop() ?? src;
                    return (
                      <>
                        <Field label="한 줄 요약">
                          <textarea className="ad-input" rows={2} value={ov.summary} placeholder="어떤 문제를 어떻게 풀었는지 한 문장으로"
                            onChange={(e) => setOv({ summary: e.target.value })} />
                        </Field>
                        <Field label="주요 성과" hint="굵은 제목 · 설명 · 누르면 팝오버로 띄울 본문 자료(이미지·GIF·▶ 프로토타입). 순서는 고른 자료가 본문에 나오는 순서로 자동으로 맞춰져요(위에 있는 게 1번).">
                          {ov.results.map((r, i) => {
                            const at = locateMedia(secs, r.media);
                            return (
                              <div key={i} className="ad-row" style={{ alignItems: "flex-start" }}>
                                <span className="ad-num">{i + 1}</span>
                                <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 6 }}>
                                  <input className="ad-input strong" value={r.title} placeholder="제목 (예: PRD 작성 기간 90% 단축)" onChange={(e) => setRes(i, { title: e.target.value })} />
                                  <textarea className="ad-input" rows={2} value={r.desc} placeholder="설명" onChange={(e) => setRes(i, { desc: e.target.value })} />
                                  <select className="ad-input" value={r.media ?? ""} onChange={(e) => setRes(i, { media: e.target.value || undefined })}>
                                    <option value="">연결 안 함(링크 없음)</option>
                                    {bodySecs.map((s, si) => (
                                      <optgroup key={s.id} label={`${si + 1}. ${plain(s.title)}`}>
                                        {s.blocks.map((b, bi) =>
                                          b.type === "embed" && b.name ? (
                                            <option key={bi} value={`embed:${b.name}`}>▶ 프로토타입 · {EMBEDS.find((e) => e.name === b.name)?.label ?? b.name}</option>
                                          ) : b.type === "image" && b.src ? (
                                            <option key={bi} value={b.src}>{/\.gif$/i.test(b.src) ? "GIF" : "이미지"} · {b.caption || b.alt || fileName(b.src)}</option>
                                          ) : null,
                                        )}
                                        <option value={`section:${s.id}`}>섹션으로 이동만(팝오버 없음)</option>
                                      </optgroup>
                                    ))}
                                  </select>
                                  {r.media && !at && <span className="ad-warn">연결한 자료를 본문에서 찾을 수 없어요. 다시 골라 주세요.</span>}
                                  {at?.block?.type === "image" && at.block.src && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={at.block.src} alt="" style={{ height: 64, width: "auto", maxWidth: 180, objectFit: "cover", borderRadius: 6, border: "1px solid #eee" }} />
                                  )}
                                </div>
                                <IconBtn title="삭제" danger onClick={() => setOv({ results: ov.results.filter((_, j) => j !== i) })}>×</IconBtn>
                              </div>
                            );
                          })}
                          <button className="ad-add" onClick={() => setOv({ results: [...ov.results, { title: "", desc: "" }] })}>+ 성과 추가</button>
                        </Field>
                      </>
                    );
                  })()}
                </Card>

                <Card id="home" title="홈 목록" desc="성과 불릿은 홈 목록에만 나와요. 상세 본문에는 넣지 않아요. PD 홈에는 첫 줄만 보여요.">
                  {p.outcomes.map((o, i) => (
                    <div key={i} className="ad-row">
                      <span className="ad-num">{i + 1}</span>
                      <input className="ad-input" value={o} onChange={(e) => setProject(slug, "outcomes", p.outcomes.map((x, j) => (j === i ? e.target.value : x)))} />
                      <MoveBtns i={i} n={p.outcomes.length} onMove={(d) => setProject(slug, "outcomes", move(p.outcomes, i, d))} />
                      <IconBtn title="삭제" danger onClick={() => setProject(slug, "outcomes", p.outcomes.filter((_, j) => j !== i))}>×</IconBtn>
                    </div>
                  ))}
                  <button className="ad-add" onClick={() => setProject(slug, "outcomes", [...p.outcomes, ""])}>+ 성과 추가</button>
                </Card>

                <Card id="top" title="상세 상단" desc="제목·히어로 아래의 인용 문단과 Skills/Tools 영역이에요.">
                  <Field label="핵심 인사이트 (인용)">
                    <textarea className="ad-input" rows={3} value={p.insight} onChange={(e) => setProject(slug, "insight", e.target.value)} />
                  </Field>
                  <Field label="형광펜 구문" hint="인사이트 안에서 형광펜으로 칠할 구절. 글자 그대로 일치해야 해요.">
                    {(p.insightHighlights ?? []).map((h, i) => {
                      const hl = p.insightHighlights ?? [];
                      const miss = h && !p.insight.includes(h);
                      return (
                        <div key={i} className="ad-row">
                          <input className={`ad-input hl${miss ? " warn" : ""}`} value={h} onChange={(e) => setProject(slug, "insightHighlights", hl.map((x, j) => (j === i ? e.target.value : x)))} />
                          {miss && <span className="ad-warn">본문에 없음</span>}
                          <IconBtn title="삭제" danger onClick={() => setProject(slug, "insightHighlights", hl.filter((_, j) => j !== i))}>×</IconBtn>
                        </div>
                      );
                    })}
                    <button className="ad-add" onClick={() => setProject(slug, "insightHighlights", [...(p.insightHighlights ?? []), ""])}>+ 구문 추가</button>
                  </Field>
                  <Field label="사용 툴">
                    {p.tools.map((t, i) => (
                      <div key={i} className="ad-row">
                        <input className="ad-input" style={{ width: 160, flex: "none" }} value={t.name} placeholder="툴 이름"
                          onChange={(e) => setProject(slug, "tools", p.tools.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                        <input className="ad-input" value={t.desc} placeholder="설명"
                          onChange={(e) => setProject(slug, "tools", p.tools.map((x, j) => (j === i ? { ...x, desc: e.target.value } : x)))} />
                        <MoveBtns i={i} n={p.tools.length} onMove={(d) => setProject(slug, "tools", move(p.tools, i, d))} />
                        <IconBtn title="삭제" danger onClick={() => setProject(slug, "tools", p.tools.filter((_, j) => j !== i))}>×</IconBtn>
                      </div>
                    ))}
                    <button className="ad-add" onClick={() => setProject(slug, "tools", [...p.tools, { name: "", desc: "" }])}>+ 툴 추가</button>
                  </Field>
                </Card>

                <Card id="sections" title={`본문 섹션 ${secs.length}개`} desc="목차 그룹(Background → Problem → Solution → Outcome)과 세부 분류 배지는 여기서 정해요."
                  right={
                    <div className="ad-row" style={{ flex: "none" }}>
                      <button className="ad-btn ghost sm" onClick={() => setOpen((o) => {
                        const n = { ...o };
                        secs.forEach((_, si) => { n[`${slug}:${si}`] = !allOpen; });
                        return n;
                      })}>{allOpen ? "모두 접기" : "모두 펼치기"}</button>
                    </div>
                  }>
                  <Field label="목차 첫 항목 이름" hint="상단 요약 영역의 목차 이름. 비우면 Overview">
                    <input className="ad-input" style={{ maxWidth: 240 }} value={p.overviewLabel ?? ""} placeholder="Overview"
                      onChange={(e) => setProject(slug, "overviewLabel", e.target.value || undefined)} />
                  </Field>

                  {secs.map((sec, si) => {
                    const key = `${slug}:${si}`;
                    const isOpen = !!open[key];
                    const toggle = () => setOpen((o) => ({ ...o, [key]: !o[key] }));
                    return (
                      <div key={si} id={`sec-${si}`} className={`ad-sec${isOpen ? " open" : ""}${sec.kind === "next" ? " next" : ""}`}>
                        <div className="ad-sec-head" onClick={toggle}>
                          <span className="ad-caret">{isOpen ? "▾" : "▸"}</span>
                          <span className="ad-sec-no">{String(si + 1).padStart(2, "0")}</span>
                          {sec.group && <span className="ad-tag group">{sec.group}</span>}
                          {sec.subgroup && <span className="ad-tag sub">{sec.subgroup}</span>}
                          {sec.kind === "next" && <span className="ad-tag next">다음 이야기</span>}
                          <span className="ad-sec-title">{sec.title || "(제목 없음)"}</span>
                          <span className="ad-sec-count">블록 {sec.blocks.length}</span>
                          <span onClick={(e) => e.stopPropagation()} className="ad-row" style={{ flex: "none", gap: 2 }}>
                            <MoveBtns i={si} n={secs.length} onMove={(d) => {
                              setSections(slug, (ss) => move(ss, si, d));
                              setOpen((o) => ({ ...o, [key]: !!o[`${slug}:${si + d}`], [`${slug}:${si + d}`]: isOpen }));
                            }} />
                            <IconBtn title="섹션 삭제" danger onClick={() => {
                              if (confirm(`"${sec.title}" 섹션을 삭제할까요? 블록 ${sec.blocks.length}개가 함께 지워져요.`)) setSections(slug, (ss) => ss.filter((_, i) => i !== si));
                            }}>×</IconBtn>
                          </span>
                        </div>

                        {isOpen && (
                          <div className="ad-sec-body">
                            <div className="ad-grid-sec">
                              <Field label="섹션 제목">
                                <input className="ad-input strong" value={sec.title}
                                  onChange={(e) => {
                                    const title = e.target.value;
                                    const nid = sectionId(title, si);
                                    // 제목이 바뀌면 id도 바뀐다. 이 섹션을 가리키던 Project Overview 성과 연결(section:<id>)도 같이 옮긴다
                                    patchProject(slug, (pp) => {
                                      const old = (pp.sections ?? [])[si]?.id;
                                      return {
                                        sections: (pp.sections ?? []).map((s, i) => (i === si ? { ...s, title, id: nid } : s)),
                                        ...(pp.overview && old ? { overview: { ...pp.overview, results: pp.overview.results.map((r) => (r.media === `section:${old}` ? { ...r, media: `section:${nid}` } : r)) } } : {}),
                                      };
                                    });
                                  }} />
                              </Field>
                              <Field label="목차 그룹">
                                <input className="ad-input" list="ad-groups" value={sec.group ?? ""} placeholder="Background"
                                  onChange={(e) => setSection(slug, si, (s) => ({ ...s, group: e.target.value || undefined }))} />
                              </Field>
                              <Field label="세부 분류 (배지)">
                                <input className="ad-input" value={sec.subgroup ?? ""} placeholder="예: Workflow"
                                  onChange={(e) => setSection(slug, si, (s) => ({ ...s, subgroup: e.target.value || undefined }))} />
                              </Field>
                            </div>
                            <div className="ad-nextrow">
                              <label>
                                <input type="checkbox" checked={sec.kind === "next"}
                                  onChange={(e) => setSection(slug, si, (s) => {
                                    const m: Section = { ...s, kind: e.target.checked ? "next" : undefined };
                                    if (!m.kind) { delete m.kind; delete m.nextSlug; }
                                    return m;
                                  })} />
                                다음 이야기로 표시 <span>(본문·목차에서 빠지고 글 끝에 시리즈 로드맵으로 나와요)</span>
                              </label>
                              {sec.kind === "next" && (
                                <select className="ad-input" style={{ width: "auto" }} value={sec.nextSlug ?? ""}
                                  onChange={(e) => setSection(slug, si, (s) => {
                                    const m: Section = { ...s, nextSlug: e.target.value || undefined };
                                    if (!m.nextSlug) delete m.nextSlug;
                                    return m;
                                  })}>
                                  <option value="">작업 중 (연결할 글 없음)</option>
                                  {content.projects.filter((x) => x.slug !== slug).map((x) => (
                                    <option key={x.slug} value={x.slug}>연결 → {plain(x.title)}</option>
                                  ))}
                                </select>
                              )}
                            </div>

                            {sec.blocks.map((block, bi) => (
                              <BlockEditor key={bi} block={block} bi={bi} n={sec.blocks.length} slug={slug}
                                onChange={(patch) => setBlock(slug, si, bi, patch)}
                                onMove={(d) => setSection(slug, si, (s) => ({ ...s, blocks: move(s.blocks, bi, d) }))}
                                onDuplicate={() => setSection(slug, si, (s) => ({ ...s, blocks: [...s.blocks.slice(0, bi + 1), JSON.parse(JSON.stringify(block)), ...s.blocks.slice(bi + 1)] }))}
                                onRemove={() => setSection(slug, si, (s) => ({ ...s, blocks: s.blocks.filter((_, j) => j !== bi) }))}
                              />
                            ))}

                            <div className="ad-addbar">
                              <span>블록 추가</span>
                              {BLOCK_ORDER.map((t) => (
                                <button key={t} style={{ "--c": BLOCK_META[t].color } as React.CSSProperties}
                                  onClick={() => setSection(slug, si, (s) => ({ ...s, blocks: [...s.blocks, newBlock(t)] }))}>
                                  + {BLOCK_META[t].label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <datalist id="ad-groups">
                    {["Background", "Problem", "Solution", "Outcome"].map((g) => <option key={g} value={g} />)}
                  </datalist>
                  <button className="ad-add" onClick={() => {
                    setSections(slug, (ss) => [...ss, { id: crypto.randomUUID().slice(0, 8), title: "새 섹션", blocks: [newBlock("text")] }]);
                    setOpen((o) => ({ ...o, [`${slug}:${secs.length}`]: true }));
                  }}>+ 섹션 추가</button>
                </Card>

                <Card id="etc" title="링크 · 코드 스니펫" desc="선택 항목이에요.">
                  <div className="ad-grid2">
                    <Field label="GitHub URL"><input className="ad-input" value={p.github_url} onChange={(e) => setProject(slug, "github_url", e.target.value)} /></Field>
                    <Field label="다운로드 URL"><input className="ad-input" value={p.download_url} onChange={(e) => setProject(slug, "download_url", e.target.value)} /></Field>
                  </div>
                  <div className="ad-grid2">
                    <Field label="스니펫 파일명">
                      <input className="ad-input" value={p.codeSnippet?.filename ?? ""} placeholder="generate-requirements.py"
                        onChange={(e) => setProject(slug, "codeSnippet", { ...(p.codeSnippet ?? {}), filename: e.target.value })} />
                    </Field>
                    <Field label="언어">
                      <input className="ad-input" value={p.codeSnippet?.lang ?? ""} placeholder="python / tsx / bash"
                        onChange={(e) => setProject(slug, "codeSnippet", { ...(p.codeSnippet ?? {}), lang: e.target.value })} />
                    </Field>
                  </div>
                  <Field label="코드">
                    <textarea className="ad-input mono" rows={8} value={p.codeSnippet?.code ?? ""} placeholder="코드를 입력하세요…"
                      onChange={(e) => setProject(slug, "codeSnippet", { ...(p.codeSnippet ?? {}), code: e.target.value })} />
                  </Field>
                </Card>
              </>
            );
          })()}
        </main>
      </div>

      {/* ── 배포 확인 ── */}
      {confirmDeploy && live && (
        <div className="ad-modal-bg" onClick={() => setConfirmDeploy(false)}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <h3>운영 사이트에 배포할까요?</h3>
            <p><b>{live.domain}</b>에 1~2분 뒤 반영돼요. 누구나 볼 수 있는 주소예요.</p>
            <ul>
              {dirty && <li>저장 안 된 변경을 먼저 저장해요</li>}
              <li><code>content.json</code>과 <code>public/images</code>만 커밋하고 <code>{target?.branch}</code> 브랜치로 push해요</li>
              <li>로컬 미리보기로 먼저 확인했는지 한 번 더 봐 주세요</li>
            </ul>
            <div className="ad-row" style={{ justifyContent: "flex-end" }}>
              <button className="ad-btn ghost" onClick={() => setConfirmDeploy(false)}>취소</button>
              <button className="ad-btn primary" onClick={deploy}>배포하기</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`ad-toast${toast.ok ? "" : " bad"}`}>{toast.ok ? "✓ " : "! "}{toast.text}</div>}
    </div>
  );
}

/* ───────────────────────────── 블록 편집 ───────────────────────────── */

function BlockEditor({ block, bi, n, slug, onChange, onMove, onDuplicate, onRemove }: {
  block: Block; bi: number; n: number; slug: string;
  onChange: (patch: Partial<Block>) => void; onMove: (d: -1 | 1) => void; onDuplicate: () => void; onRemove: () => void;
}) {
  const meta = BLOCK_META[block.type] ?? BLOCK_META.text;
  return (
    <div className="ad-block" style={{ "--c": meta.color } as React.CSSProperties}>
      <div className="ad-block-head">
        <span className="ad-block-type">{meta.label}</span>
        <span style={{ flex: 1 }} />
        <MoveBtns i={bi} n={n} onMove={onMove} />
        <IconBtn title="복제" onClick={onDuplicate}>⧉</IconBtn>
        <IconBtn title="블록 삭제" danger onClick={onRemove}>×</IconBtn>
      </div>

      {block.type === "text" && (
        <textarea className="ad-input" rows={Math.min(10, Math.max(3, (block.content ?? "").split("\n").length + 1))} value={block.content ?? ""}
          placeholder="본문 (**굵게**, 줄바꿈 지원)" onChange={(e) => onChange({ content: e.target.value })} />
      )}

      {block.type === "image" && (
        <div className="ad-imgblock">
          <div className="ad-imgprev" style={{ width: 180, aspectRatio: "16 / 10" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {block.src ? <img src={block.src} alt="" style={{ objectFit: "contain" }} /> : <span>이미지 없음</span>}
          </div>
          <div style={{ flex: 1, display: "grid", gap: 8 }}>
            <div className="ad-row">
              <input className="ad-input" value={block.src ?? ""} placeholder="/images/프로젝트/파일명.png" onChange={(e) => onChange({ src: e.target.value })} />
              <label className="ad-btn ghost sm" style={{ whiteSpace: "nowrap" }}>
                파일 선택
                <input type="file" accept="image/*" hidden onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const src = await upload(f, slug);
                  if (src) onChange({ src });
                  e.target.value = "";
                }} />
              </label>
            </div>
            <input className="ad-input" value={block.alt ?? ""} placeholder="대체 텍스트 (alt)" onChange={(e) => onChange({ alt: e.target.value })} />
            <input className="ad-input" value={block.caption ?? ""} placeholder="캡션 (선택)" onChange={(e) => onChange({ caption: e.target.value })} />
          </div>
        </div>
      )}

      {block.type === "callout" && (
        <div className="ad-tint" style={{ display: "grid", gap: 8 }}>
          <input className="ad-input strong" value={block.label ?? ""} placeholder="소제목 (예: Lesson Learned)" onChange={(e) => onChange({ label: e.target.value })} />
          <textarea className="ad-input" rows={3} value={block.content ?? ""} placeholder="콜아웃 본문" onChange={(e) => onChange({ content: e.target.value })} />
          <select className="ad-input" style={{ width: 120 }} value={block.tone ?? ""} onChange={(e) => onChange({ tone: (e.target.value || undefined) as Block["tone"] })}>
            <option value="">파랑 (기본)</option>
            <option value="orange">주황</option>
          </select>
        </div>
      )}

      {block.type === "list" && (
        <div>
          <div className="ad-tone">
            <span>번호 색</span>
            {([["", "기본 (파랑)", "#2c5cff"], ["red", "빨강", "#f04452"], ["orange", "주황", "#FF7B00"]] as const).map(([v, label, color]) => (
              <button key={v} type="button" className={(block.tone ?? "") === v ? "on" : ""} onClick={() => onChange({ tone: v || undefined })}>
                <i style={{ background: color }}>1</i>{label}
              </button>
            ))}
          </div>
          <div className="ad-tone">
            <span>모양</span>
            {([["", "카드 (제목·내용 한 줄)"], ["stacked", "제목 아래 내용"]] as const).map(([v, label]) => (
              <button key={v} type="button" className={(block.layout ?? "") === v ? "on" : ""} style={{ paddingLeft: 10 }} onClick={() => onChange({ layout: v || undefined })}>
                {label}
              </button>
            ))}
          </div>
          {(block.items ?? []).map((item, ii, arr) => (
            <div key={ii} className="ad-row">
              <span className="ad-num">{ii + 1}</span>
              <input className="ad-input" style={{ width: 160, flex: "none" }} value={item.title ?? ""} placeholder="제목 (선택)"
                onChange={(e) => onChange({ items: arr.map((x, j) => (j === ii ? { ...x, title: e.target.value } : x)) })} />
              <input className="ad-input" value={item.content} placeholder="내용"
                onChange={(e) => onChange({ items: arr.map((x, j) => (j === ii ? { ...x, content: e.target.value } : x)) })} />
              <MoveBtns i={ii} n={arr.length} onMove={(d) => onChange({ items: move(arr, ii, d) })} />
              <IconBtn title="삭제" danger onClick={() => onChange({ items: arr.filter((_, j) => j !== ii) })}>×</IconBtn>
            </div>
          ))}
          <button className="ad-add sm" onClick={() => onChange({ items: [...(block.items ?? []), { title: "", content: "" }] })}>+ 항목</button>
        </div>
      )}

      {block.type === "table" && (
        <div>
          <select className="ad-input" style={{ width: 140, marginBottom: 8 }} value={block.tone ?? ""} onChange={(e) => onChange({ tone: (e.target.value || undefined) as Block["tone"] })}>
            <option value="">항목 색: 파랑</option>
            <option value="orange">항목 색: 주황</option>
          </select>
          {(block.rows ?? []).map((row, ri, arr) => (
            <div key={ri} className="ad-row">
              <input className="ad-input term" style={{ width: 170, flex: "none" }} value={row.term} placeholder="항목"
                onChange={(e) => onChange({ rows: arr.map((x, j) => (j === ri ? { ...x, term: e.target.value } : x)) })} />
              <input className="ad-input" value={row.desc} placeholder="설명"
                onChange={(e) => onChange({ rows: arr.map((x, j) => (j === ri ? { ...x, desc: e.target.value } : x)) })} />
              <MoveBtns i={ri} n={arr.length} onMove={(d) => onChange({ rows: move(arr, ri, d) })} />
              <IconBtn title="삭제" danger onClick={() => onChange({ rows: arr.filter((_, j) => j !== ri) })}>×</IconBtn>
            </div>
          ))}
          <button className="ad-add sm" onClick={() => onChange({ rows: [...(block.rows ?? []), { term: "", desc: "" }] })}>+ 행</button>
        </div>
      )}

      {block.type === "step" && (
        <div style={{ display: "grid", gap: 8 }}>
          <div className="ad-row">
            <input className="ad-input" style={{ width: 70, flex: "none" }} value={block.step ?? ""} placeholder="0" onChange={(e) => onChange({ step: e.target.value })} />
            <input className="ad-input strong" value={block.title ?? ""} placeholder="제목 (예: 구조화 파일 파싱)" onChange={(e) => onChange({ title: e.target.value })} />
          </div>
          <div className="ad-row">
            <input className="ad-input" value={block.tag ?? ""} placeholder="태그 (예: SCRIPT, LLM)" onChange={(e) => onChange({ tag: e.target.value })} />
            <select className="ad-input" style={{ width: 120, flex: "none" }} value={block.tagColor ?? "gray"} onChange={(e) => onChange({ tagColor: e.target.value })}>
              <option value="gray">회색</option>
              <option value="green">초록</option>
              <option value="purple">보라</option>
              <option value="blue">파랑</option>
              <option value="orange">주황</option>
            </select>
          </div>
          <textarea className="ad-input" rows={3} value={block.content ?? ""} placeholder="본문 (**굵게**, >코드< 지원)" onChange={(e) => onChange({ content: e.target.value })} />
        </div>
      )}

      {block.type === "code" && (
        <div style={{ display: "grid", gap: 8 }}>
          <div className="ad-row">
            <input className="ad-input" value={block.filename ?? ""} placeholder="파일명 (예: example.py)" onChange={(e) => onChange({ filename: e.target.value })} />
            <input className="ad-input" value={block.lang ?? ""} placeholder="python / tsx / bash" onChange={(e) => onChange({ lang: e.target.value })} />
          </div>
          <textarea className="ad-input mono" rows={6} value={block.code ?? ""} onChange={(e) => onChange({ code: e.target.value })} />
        </div>
      )}

      {block.type === "spacer" && (
        <div className="ad-row">
          <span className="ad-label" style={{ margin: 0 }}>높이 px</span>
          <input type="number" min={4} max={200} className="ad-input" style={{ width: 90, flex: "none" }} value={block.height ?? 20}
            onChange={(e) => onChange({ height: Number(e.target.value) })} />
          <div style={{ flex: 1, borderTop: "2px dashed #e5e8eb" }} />
        </div>
      )}

      {block.type === "divider" && <div style={{ borderTop: "1px solid #e5e8eb", margin: "6px 0" }} />}

      {block.type === "embed" && (
        <div style={{ display: "grid", gap: 6 }}>
          <select className="ad-input" value={block.name ?? ""} onChange={(e) => onChange({ name: e.target.value })}>
            {!EMBEDS.some((x) => x.name === block.name) && <option value={block.name ?? ""}>알 수 없는 인터랙션 ({block.name || "비어 있음"})</option>}
            {EMBEDS.map((x) => (
              <option key={x.name} value={x.name}>{x.label}</option>
            ))}
          </select>
          <span style={{ fontSize: 12, color: "#8b95a1" }}>
            코드로 만든 인터랙션이에요. 자막·화면 흐름은 {EMBEDS.find((x) => x.name === block.name)?.source ?? "코드"}에서 고쳐요.
          </span>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── 스타일 ───────────────────────────── */

function AdminStyles() {
  return (
    <style>{`
      .site-nav, footer { display: none !important; }
      main { padding-top: 0 !important; }
      .ad-root { min-height: 100vh; background: #f4f5f7; color: #191f28; font-family: 'Pretendard Variable', Pretendard, -apple-system, sans-serif; letter-spacing: -0.02em; font-size: 14px; }
      .ad-center { display: flex; align-items: center; justify-content: center; color: #8b95a1; }
      .ad-root *, .ad-root *::before, .ad-root *::after { box-sizing: border-box; }

      /* login */
      .ad-login { background: #fff; border-radius: 20px; padding: 40px; width: 340px; box-shadow: 0 8px 32px rgba(0,0,0,.08); display: grid; gap: 12px; }
      .ad-login-title { font-size: 22px; font-weight: 700; color: #191f28; letter-spacing: -0.04em; }
      .ad-login-sub { font-size: 13px; color: #8b95a1; margin: -6px 0 12px; }
      .ad-err { font-size: 12px; color: #f04452; }

      /* top bar */
      .ad-top { position: sticky; top: 0; z-index: 50; height: 60px; display: flex; align-items: center; gap: 10px; padding: 0 20px; background: #191f28; color: #fff; }
      .ad-brand { font-weight: 700; font-size: 15px; letter-spacing: -0.03em; margin-right: 6px; }
      .ad-site { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; padding: 5px 11px; border-radius: 99px; color: #fff; text-decoration: none; }
      .ad-site-dom { font-weight: 400; opacity: .75; }
      .ad-status { margin-left: auto; display: inline-flex; align-items: center; gap: 7px; font-size: 12px; color: #d1d6db; }
      .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
      .dot.amber { background: #ffb331; box-shadow: 0 0 0 3px rgba(255,179,49,.2); }
      .dot.blue { background: #4f9dff; }
      .dot.green { background: #3fd599; }

      /* buttons */
      .ad-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 10px; border: none; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; transition: background .15s, opacity .15s; }
      .ad-btn:disabled { opacity: .4; cursor: default; }
      .ad-btn.sm { height: 34px; font-size: 12px; padding: 0 12px; }
      .ad-btn.full { width: 100%; height: 44px; }
      .ad-btn.dark { background: #191f28; color: #fff; }
      .ad-btn.light { background: #fff; color: #191f28; }
      .ad-btn.primary { background: #3182f6; color: #fff; }
      .ad-btn.primary:not(:disabled):hover { background: #1b64da; }
      .ad-btn.ghost { background: #f2f4f6; color: #4e5968; }
      .ad-btn.ghost:hover { background: #e5e8eb; }
      .ad-btn.ghost-dark { background: rgba(255,255,255,.08); color: #d1d6db; font-weight: 500; }
      .ad-btn.ghost-dark:hover { background: rgba(255,255,255,.14); }
      .ad-btn kbd { font: inherit; font-size: 10px; font-weight: 500; color: #8b95a1; border: 1px solid #e5e8eb; border-radius: 4px; padding: 0 4px; }
      .ad-icon { width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; border: none; background: none; color: #8b95a1; border-radius: 6px; cursor: pointer; font-size: 13px; flex: none; }
      .ad-icon:hover:not(:disabled) { background: #f2f4f6; color: #191f28; }
      .ad-icon.danger:hover:not(:disabled) { background: #fff0f1; color: #f04452; }
      .ad-icon:disabled { color: #e5e8eb; cursor: default; }
      .ad-move { display: inline-flex; flex: none; }
      .ad-add { font: inherit; font-size: 13px; color: #3182f6; background: #fff; border: 1px dashed #b5d3ff; border-radius: 10px; padding: 8px 14px; cursor: pointer; margin-top: 4px; }
      .ad-add:hover { background: #f2f8ff; }
      .ad-add.sm { font-size: 12px; padding: 5px 10px; }

      /* layout */
      .ad-body { display: grid; grid-template-columns: 248px minmax(0, 1fr); gap: 28px; max-width: 1180px; margin: 0 auto; padding: 28px 24px 120px; }
      .ad-side { position: sticky; top: 88px; align-self: start; max-height: calc(100vh - 108px); overflow: auto; padding-right: 4px; }
      .ad-side-group { margin-top: 20px; }
      .ad-side-cap { display: flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 700; color: #8b95a1; letter-spacing: .02em; padding: 0 12px 6px; }
      .ad-side-cap i { width: 6px; height: 6px; border-radius: 50%; }
      .ad-side-item { display: grid; gap: 2px; width: 100%; text-align: left; border: none; background: none; padding: 10px 12px; border-radius: 10px; cursor: pointer; font: inherit; color: #4e5968; }
      .ad-side-item:hover { background: rgba(0,0,0,.035); }
      .ad-side-item.on { background: #fff; color: #191f28; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
      .ad-side-title { font-size: 13px; font-weight: 600; line-height: 1.4; }
      .ad-side-meta { font-size: 11px; color: #8b95a1; }
      .ad-outline { display: grid; padding: 6px 0 8px 14px; margin-left: 12px; border-left: 1px solid #e5e8eb; }
      .ad-outline a { font-size: 12px; color: #6b7684; text-decoration: none; padding: 4px 8px; border-radius: 6px; line-height: 1.35; }
      .ad-outline a:hover { background: rgba(0,0,0,.04); color: #191f28; }
      .ad-outline a.sub { padding-left: 16px; display: grid; }
      .ad-outline a em { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-style: italic; font-weight: 700; font-size: 11px; color: #191f28; margin: 6px 0 2px -8px; }
      .ad-outline a.sub span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      .ad-main { display: grid; gap: 16px; align-content: start; }
      .ad-pagehead { padding: 4px 4px 4px; }
      .ad-eyebrow { font-size: 12px; color: #8b95a1; margin-bottom: 6px; }
      .ad-pagehead h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.04em; line-height: 1.35; }
      .ad-card { background: #fff; border-radius: 16px; padding: 24px 28px 26px; scroll-margin-top: 84px; }
      .ad-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; }
      .ad-card-head h2 { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: -0.03em; }
      .ad-card-head p { margin: 4px 0 0; font-size: 12.5px; color: #8b95a1; line-height: 1.5; }

      /* fields */
      .ad-field { margin-bottom: 16px; min-width: 0; }
      .ad-field:last-child { margin-bottom: 0; }
      .ad-label { display: block; font-size: 12px; font-weight: 600; color: #6b7684; margin-bottom: 6px; }
      .ad-hint { font-size: 11.5px; color: #8b95a1; margin-top: 6px; line-height: 1.5; }
      .ad-hint b { color: #4e5968; }
      .ad-hint code, .ad-modal code { font-size: 11px; background: #f2f4f6; padding: 1px 5px; border-radius: 4px; }
      .ad-input { width: 100%; min-width: 0; flex: 1; border: 1px solid #e5e8eb; background: #fff; border-radius: 10px; padding: 9px 12px; font: inherit; font-size: 13.5px; color: #191f28; outline: none; line-height: 1.6; transition: border-color .15s, box-shadow .15s; }
      textarea.ad-input { resize: vertical; display: block; }
      .ad-input:focus { border-color: #3182f6; box-shadow: 0 0 0 3px rgba(49,130,246,.12); }
      .ad-input.strong { font-weight: 600; }
      .ad-input.mono { font-family: 'SF Mono', Menlo, monospace; font-size: 12px; background: #f9fafb; }
      .ad-input.term { font-weight: 600; color: #1a3fd0; }
      .ad-input.hl { background: rgba(49,130,246,.07); }
      .ad-input.warn { border-color: #ffb331; }
      .ad-warn { font-size: 11px; color: #c76a12; white-space: nowrap; }
      .ad-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
      .ad-row:last-child { margin-bottom: 0; }
      .ad-num { flex: none; width: 24px; height: 24px; border-radius: 7px; background: #f2f4f6; color: #6b7684; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
      .ad-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
      .ad-grid-sec { display: grid; grid-template-columns: minmax(0, 1fr) 160px 150px; gap: 0 10px; }

      /* images */
      .ad-imggrid { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 24px; }
      .ad-imgprev { margin-top: 10px; border-radius: 8px; overflow: hidden; background: #f2f4f6; border: 1px solid #eef0f2; display: flex; align-items: center; justify-content: center; }
      .ad-imgprev img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .ad-imgprev span { font-size: 11px; color: #b0b8c1; }
      .ad-imgblock { display: flex; gap: 14px; align-items: flex-start; }
      .ad-imgblock .ad-imgprev { margin-top: 0; flex: none; background: #f9fafb; }

      /* sections */
      .ad-sec { border: 1px solid #eef0f2; border-radius: 12px; margin-bottom: 8px; background: #fff; scroll-margin-top: 84px; }
      .ad-sec.open { border-color: #d1d6db; box-shadow: 0 2px 10px rgba(0,0,0,.04); }
      .ad-sec.next { border-style: dashed; }
      .ad-sec-head { display: flex; align-items: center; gap: 8px; padding: 10px 10px 10px 14px; cursor: pointer; user-select: none; }
      .ad-sec-head:hover { background: #fafbfc; border-radius: 12px; }
      .ad-caret { color: #b0b8c1; font-size: 11px; width: 10px; }
      .ad-sec-no { font-size: 11px; font-weight: 700; color: #b0b8c1; font-variant-numeric: tabular-nums; }
      .ad-sec-title { font-weight: 600; font-size: 14px; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ad-sec-count { font-size: 11px; color: #b0b8c1; white-space: nowrap; }
      .ad-tag { font-size: 11px; padding: 2px 8px; border-radius: 6px; white-space: nowrap; flex: none; }
      .ad-tag.group { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-style: italic; font-weight: 700; color: #191f28; background: #f2f4f6; }
      .ad-tag.sub { background: #e8f3ff; color: #1b64da; font-weight: 600; }
      .ad-tag.next { background: #fff3e0; color: #c76a12; font-weight: 600; }
      .ad-sec-body { padding: 6px 16px 16px; border-top: 1px solid #f2f4f6; }
      .ad-sec-body > .ad-grid-sec { margin-top: 12px; }
      .ad-nextrow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 12.5px; color: #4e5968; margin: 0 0 14px; }
      .ad-nextrow label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
      .ad-nextrow label span { color: #8b95a1; }

      /* blocks */
      .ad-block { position: relative; border: 1px solid #eef0f2; border-left: 3px solid var(--c); border-radius: 10px; padding: 8px 12px 12px; margin-bottom: 8px; background: #fff; }
      .ad-block-head { display: flex; align-items: center; gap: 2px; margin-bottom: 6px; }
      .ad-block-type { font-size: 11px; font-weight: 700; color: var(--c); }
      .ad-tone { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
      .ad-tone > span { font-size: 11px; color: #8b95a1; margin-right: 2px; }
      .ad-tone button { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 12px; color: #4e5968; background: #fff; border: 1px solid #e5e8eb; border-radius: 8px; padding: 3px 10px 3px 4px; cursor: pointer; }
      .ad-tone button.on { border-color: #191f28; color: #191f28; font-weight: 600; }
      .ad-tone i { font-style: normal; width: 18px; height: 18px; border-radius: 5px; color: #fff; font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
      .ad-tint .ad-input { background: #f5f8ff; border-color: #dbe6ff; }
      .ad-addbar { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 10px; padding-top: 10px; border-top: 1px dashed #eef0f2; }
      .ad-addbar span { font-size: 11px; color: #8b95a1; margin-right: 4px; }
      .ad-addbar button { font: inherit; font-size: 12px; color: var(--c); background: #fff; border: 1px solid #e5e8eb; border-radius: 8px; padding: 4px 10px; cursor: pointer; }
      .ad-addbar button:hover { border-color: var(--c); }

      /* modal & toast */
      .ad-modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,.35); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 16px; }
      .ad-modal { background: #fff; border-radius: 18px; padding: 26px 26px 20px; width: 440px; max-width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,.2); }
      .ad-modal h3 { margin: 0 0 8px; font-size: 18px; letter-spacing: -0.03em; }
      .ad-modal p { margin: 0 0 12px; font-size: 13.5px; color: #4e5968; line-height: 1.6; }
      .ad-modal ul { margin: 0 0 20px; padding-left: 18px; font-size: 12.5px; color: #6b7684; line-height: 1.8; }
      .ad-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); background: #191f28; color: #fff; font-size: 13px; padding: 12px 18px; border-radius: 12px; z-index: 120; box-shadow: 0 8px 24px rgba(0,0,0,.2); max-width: calc(100vw - 32px); }
      .ad-toast.bad { background: #f04452; }

      @media (max-width: 900px) {
        .ad-body { grid-template-columns: 1fr; }
        .ad-side { position: static; max-height: none; }
        .ad-grid2, .ad-grid-sec, .ad-imggrid { grid-template-columns: 1fr; }
        .ad-site-dom, .ad-status { display: none; }
      }
    `}</style>
  );
}
