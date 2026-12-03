import { EMBEDS } from "@/lib/embeds";

/**
 * Project Overview 주요 성과 ↔ 본문 자료 연결(2026-12-03).
 *  · media: 본문 이미지 src(GIF 포함) | "embed:<이름>"(인터랙션 블록) | "section:<섹션 id>"(팝오버 없이 섹션으로 이동)
 *  · 성과를 누르면 그 자료를 팝오버로 띄우고, 팝오버의 "본문에서 보기"로 본문 위치로 간다
 *  · 순서: 연결한 자료가 본문에서 나오는 순서(위에 있는 게 1번, 2026-12-03 사용자 지정). 연결 없는 성과는 맨 뒤
 * 상세(서버)와 Admin(클라이언트)이 같이 쓴다.
 */

type BlockLike = { type: string; src?: string; name?: string; alt?: string; caption?: string };
type SectionLike = { id: string; title: string; kind?: string; blocks: BlockLike[] };

export type OverviewKind = "prototype" | "gif" | "image" | "section";

/** 상세에서 그리는 성과 한 줄(연결 자료를 풀어 둔 것) */
export interface OverviewItem {
  title: string;
  desc: string;
  /** 없으면 링크 없음 */
  kind?: OverviewKind;
  /** content.json의 media 값. 본문 위치를 찾을 때 쓴다(data-media) */
  media?: string;
  /** 이미지·GIF */
  src?: string;
  alt?: string;
  caption?: string;
  /** 인터랙션 블록 이름 */
  embed?: string;
  /** 썸네일(이미지는 src, 인터랙션은 embeds.ts의 thumb) */
  thumb?: string;
  sectionId?: string;
  sectionTitle?: string;
}

export const OVERVIEW_KIND_LABEL: Record<OverviewKind, string> = {
  prototype: "프로토타입",
  gif: "GIF",
  image: "이미지",
  section: "본문",
};

/** media가 본문 몇 번째 섹션·블록에 있는지. 다음 이야기(kind: "next") 섹션은 본문이 아니라서 뺀다 */
export function locateMedia<S extends SectionLike>(sections: S[], media?: string) {
  if (!media) return null;
  const body = sections.filter((s) => s.kind !== "next");
  for (let si = 0; si < body.length; si++) {
    const section = body[si];
    if (media === `section:${section.id}`) return { si, bi: -1, section, block: undefined };
    for (let bi = 0; bi < section.blocks.length; bi++) {
      const block = section.blocks[bi];
      if (block.type === "image" && block.src && block.src === media) return { si, bi, section, block };
      if (block.type === "embed" && block.name && media === `embed:${block.name}`) return { si, bi, section, block };
    }
  }
  return null;
}

/** 본문에 나오는 순서로 정렬(같은 위치·연결 없음은 입력 순서 유지) */
export function sortByArticle<T extends { media?: string }>(sections: SectionLike[], results: T[]): T[] {
  const key = (r: T): [number, number] => {
    const at = locateMedia(sections, r.media);
    return at ? [at.si, at.bi] : [Infinity, Infinity];
  };
  return results
    .map((r, i) => ({ r, i, k: key(r) }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.i - b.i)
    .map((x) => x.r);
}

export function resolveOverview(sections: SectionLike[], results: { title: string; desc: string; media?: string }[]): OverviewItem[] {
  return sortByArticle(sections, results)
    .filter((r) => r.title?.trim() || r.desc?.trim())
    .map((r) => {
      const base: OverviewItem = { title: r.title, desc: r.desc };
      const at = locateMedia(sections, r.media);
      if (!at) return base;
      const sectionTitle = at.section.title.replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();
      const linked = { ...base, media: r.media, sectionId: at.section.id, sectionTitle };
      const b = at.block;
      if (!b) return { ...linked, kind: "section" as const };
      if (b.type === "embed") {
        const meta = EMBEDS.find((e) => e.name === b.name);
        return { ...linked, kind: "prototype" as const, embed: b.name, thumb: meta?.thumb, alt: meta?.label };
      }
      const gif = /\.gif$/i.test(b.src ?? "");
      return { ...linked, kind: gif ? ("gif" as const) : ("image" as const), src: b.src, thumb: b.src, alt: b.alt || r.title, caption: b.caption };
    });
}
