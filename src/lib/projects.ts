import contentData from "@/data/content.json";
import type { CollectionId } from "@/lib/collections";

export interface Tool {
  name: string;
  desc: string;
}

export type Block =
  | { type: "text"; content: string }
  | { type: "image"; src: string; alt?: string; caption?: string }
  | { type: "code"; code: string; lang?: string; filename?: string }
  | { type: "callout"; label: string; content: string; tone?: "orange" }
  | { type: "list"; items: { title?: string; content: string }[]; /** 번호 색. 비우면 기본(파랑) */ tone?: "red" | "orange"; /** 모양. 비우면 카드형(제목·내용 한 줄), "stacked"면 제목 아래 내용 */ layout?: "stacked" }
  | { type: "table"; rows: { term: string; desc: string }[]; /** 항목 글자 색. 비우면 기본(파랑) */ tone?: "orange" }
  | { type: "spacer"; height?: number }
  | { type: "divider" }
  | { type: "step"; step?: string; title: string; tag?: string; tagColor?: string; content: string }
  /** 코드로 만든 인터랙션(예: 시나리오 프로토타입 플레이어). name 목록은 src/lib/embeds.ts */
  | { type: "embed"; name: string };

export interface Section {
  id: string;
  title: string;
  /** 목차 그룹 레이블 (Admin에서 직접 입력). 같은 값이 이어지면 한 그룹으로 묶인다 */
  group?: string;
  /** 목차 세부 분류 (예: Solution 안의 Workflow). 같은 group 안에서 같은 값이 이어지면 한 묶음 */
  subgroup?: string;
  /** "next"면 본문 밖 '다음 이야기'(시리즈 로드맵)로 그린다. 목차에서도 빠진다 */
  kind?: "next";
  /** 다음 이야기와 이어지는 공개 프로젝트 slug. 비어 있으면 '작업 중'(흑백·링크 없음) */
  nextSlug?: string;
  blocks: Block[];
}

/** Project Overview의 주요 성과 한 줄 */
export interface OverviewResult {
  /** 굵은 제목(예: PRD 작성 기간 90% 단축) */
  title: string;
  desc: string;
  /**
   * 누르면 팝오버로 띄울 본문 자료(src/lib/overview.ts).
   * 본문 이미지 src(GIF 포함) | "embed:<이름>"(인터랙션) | "section:<섹션 id>"(팝오버 없이 섹션으로 이동). 비우면 링크 없음.
   * 성과 순서는 이 자료가 본문에 나오는 순서로 자동 정렬된다(2026-12-03 사용자 지정)
   */
  media?: string;
}

/**
 * 상세 표지(히어로) 바로 아래 Project Overview(2026-12-03).
 * 소개·본문은 스토리텔링으로 흥미를 끌고, 오버뷰는 채용 담당자가 역량을 빠르게 판단하도록 역할을 나눈다.
 * 홈 목록 성과(outcomes)와는 별개 필드다.
 */
export interface ProjectOverview {
  summary: string;
  results: OverviewResult[];
}

export interface Project {
  slug: string;
  thumbnail?: string;
  heroThumbnail?: string;
  title: string;
  category: string;
  catClass: "design-system" | "ai" | "ux";
  /** 상위 분류. 미지정이면 undefined — 목록에서는 그대로 노출된다. */
  collection?: CollectionId;
  date: string;
  tags: string[];
  outcomes: string[];
  tools: Tool[];
  insight: string;
  insightHighlights?: string[];
  codeSnippet?: { code: string; lang?: string; filename?: string };
  sections?: Section[];
  /** 목차 첫 항목 이름. 비우면 Overview */
  overviewLabel?: string;
  /** 표지 바로 아래 Project Overview. 없으면 그리지 않는다 */
  overview?: ProjectOverview;
  github_url: string;
  download_url: string;
}

export interface Hero {
  name: string;
  role: string;
  bio: string;
  github: string;
  linkedin: string;
}

export const hero: Hero = contentData.hero;
export const projects: Project[] = contentData.projects as Project[];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
