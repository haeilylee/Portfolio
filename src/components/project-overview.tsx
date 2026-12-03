"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import EmbedBlock from "@/components/embed-block";
import { scrollToElement } from "@/components/toc-nav";
import type { OverviewVariant } from "@/components/overview-variants";
import { OVERVIEW_KIND_LABEL, type OverviewItem, type OverviewKind } from "@/lib/overview";
import s from "./project-overview.module.css";

/**
 * 상세 표지(히어로) 바로 아래 Project Overview (2026-12-03 사용자 지정).
 * 소개·본문(스토리텔링)은 흥미를, 오버뷰는 채용 담당자의 빠른 역량 판단을 맡는다.
 *  · 성과를 누르면 연결한 본문 자료(이미지·GIF·프로토타입)를 팝오버로 띄운다. "본문에서 보기"로 그 위치로 간다
 *  · 프로토타입은 파란 ▶ 버튼으로 다른 자료와 구분한다(사용자 요청: 프로토타입이 있다는 게 티 나게)
 *  · 성과 순서는 연결한 자료가 본문에 나오는 순서(src/lib/overview.ts)
 * 시안 비교: /preview/overview/{a,b,c}. 상세에 쓰는 시안은 overview-variants.ts의 OVERVIEW_CHOSEN
 */
export default function ProjectOverview({ summary, items, variant = "a" }: { summary?: string; items: OverviewItem[]; variant?: OverviewVariant }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const jump = useCallback((it: OverviewItem) => {
    setOpen(null);
    requestAnimationFrame(() => {
      const el =
        (it.media ? Array.from(document.querySelectorAll("[data-media]")).find((n) => n.getAttribute("data-media") === it.media) : undefined) ??
        (it.sectionId ? document.getElementById(it.sectionId) : null);
      if (!el) return;
      scrollToElement(el);
      if (it.sectionId) history.replaceState(null, "", `#${encodeURIComponent(it.sectionId)}`);
    });
  }, []);

  const text = summary?.trim();
  if (!text && items.length === 0) return null;

  const activate = (i: number) => {
    const it = items[i];
    if (it.kind === "section") jump(it);
    else if (it.kind) setOpen(i);
  };

  return (
    <section aria-label="Project Overview" className={s.root} data-variant={variant}>
      <div className={s.label}>Project Overview</div>
      {text && <p className={s.summary}>{text}</p>}
      {items.length > 0 && (
        <>
          <div className={s.sub}>주요 성과</div>
          {variant === "a" && <ListA items={items} onOpen={activate} />}
          {variant === "b" && <ListB items={items} onOpen={activate} />}
          {variant === "c" && <ListC items={items} onOpen={activate} />}
        </>
      )}
      {open !== null && items[open] && <Popover item={items[open]} onClose={close} onJump={() => jump(items[open])} />}
    </section>
  );
}

const ACTION: Record<OverviewKind, string> = {
  prototype: "프로토타입 보기",
  gif: "GIF 보기",
  image: "이미지 보기",
  section: "본문 보기",
};

function KindIcon({ kind }: { kind: OverviewKind }) {
  if (kind === "prototype" || kind === "gif")
    return (
      <svg width="9" height="10" viewBox="0 0 9 10" aria-hidden className={s.icon}>
        <path d="M1 1.13v7.74a.6.6 0 0 0 .91.51l6.3-3.87a.6.6 0 0 0 0-1.02L1.91.62A.6.6 0 0 0 1 1.13Z" fill="currentColor" />
      </svg>
    );
  if (kind === "image")
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className={s.icon}>
        <rect x="1.1" y="1.6" width="9.8" height="8.8" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2 9.2 4.6 6.4l1.9 1.9 1.3-1.3 2.2 2.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    );
  return <span aria-hidden className={s.icon}>→</span>;
}

/** 무엇이 열리는지 알려 주는 버튼 모양 표시. 프로토타입만 파란색 */
function Action({ kind }: { kind: OverviewKind }) {
  return (
    <span className={s.action} data-kind={kind}>
      <KindIcon kind={kind} />
      {ACTION[kind]}
    </span>
  );
}

/** 연결이 있으면 버튼(팝오버), 없으면 그냥 상자 */
function Trigger({ it, className, onClick, children }: { it: OverviewItem; className: string; onClick: () => void; children: React.ReactNode }) {
  if (!it.kind) return <div className={className}>{children}</div>;
  return (
    <button type="button" className={`${className} ${s.trigger}`} data-kind={it.kind} onClick={onClick} aria-haspopup={it.kind === "section" ? undefined : "dialog"}>
      {children}
    </button>
  );
}

type ListProps = { items: OverviewItem[]; onOpen: (i: number) => void };

/** A · 카드 2열, 카드 아래 보기 버튼 */
function ListA({ items, onOpen }: ListProps) {
  return (
    <ul className={s.gridA}>
      {items.map((it, i) => (
        <li key={i}>
          <Trigger it={it} className={s.cardA} onClick={() => onOpen(i)}>
            <span className={s.title}>{it.title}</span>
            {it.desc && <span className={s.desc}>{it.desc}</span>}
            {it.kind && (
              <span className={s.footA}>
                <Action kind={it.kind} />
              </span>
            )}
          </Trigger>
        </li>
      ))}
    </ul>
  );
}

/** B · 번호 목록, 오른쪽 보기 버튼 */
function ListB({ items, onOpen }: ListProps) {
  return (
    <ol className={s.listB}>
      {items.map((it, i) => (
        <li key={i}>
          <Trigger it={it} className={s.rowB} onClick={() => onOpen(i)}>
            <span className={s.numB}>{String(i + 1).padStart(2, "0")}</span>
            <span className={s.bodyB}>
              <span className={s.title}>{it.title}</span>
              {it.desc && <span className={s.desc}>{it.desc}</span>}
            </span>
            {it.kind && (
              <span className={s.endB}>
                <Action kind={it.kind} />
              </span>
            )}
          </Trigger>
        </li>
      ))}
    </ol>
  );
}

/** C · 썸네일 목록, 프로토타입·GIF는 ▶ 배지 */
function ListC({ items, onOpen }: ListProps) {
  return (
    <ul className={s.listC}>
      {items.map((it, i) => (
        <li key={i}>
          <Trigger it={it} className={s.rowC} onClick={() => onOpen(i)}>
            <span className={s.thumbC} data-kind={it.kind ?? "none"} aria-hidden>
              {it.thumb && it.kind === "prototype" ? (
                <span className={s.phoneC}>
                  <Image src={it.thumb} alt="" fill sizes="64px" className={s.phoneImg} />
                </span>
              ) : it.thumb ? (
                <Image src={it.thumb} alt="" fill sizes="(max-width: 640px) 120px, 184px" className={s.thumbImg} unoptimized={it.kind === "gif"} />
              ) : null}
              {(it.kind === "prototype" || it.kind === "gif") && (
                <span className={s.playC} data-kind={it.kind}>
                  <svg width="12" height="14" viewBox="0 0 9 10" aria-hidden>
                    <path d="M1 1.13v7.74a.6.6 0 0 0 .91.51l6.3-3.87a.6.6 0 0 0 0-1.02L1.91.62A.6.6 0 0 0 1 1.13Z" fill="currentColor" />
                  </svg>
                </span>
              )}
              {it.kind && it.kind !== "section" && <span className={s.badgeC} data-kind={it.kind}>{OVERVIEW_KIND_LABEL[it.kind]}</span>}
            </span>
            <span className={s.bodyC}>
              <span className={s.title}>{it.title}</span>
              {it.desc && <span className={s.desc}>{it.desc}</span>}
              {it.kind && (
                <span className={s.linkC} data-kind={it.kind}>
                  {ACTION[it.kind]} <span aria-hidden>→</span>
                </span>
              )}
            </span>
          </Trigger>
        </li>
      ))}
    </ul>
  );
}

/** 세 시안 공통 팝오버: 연결한 본문 자료를 그대로 보여 준다. Esc·바깥 클릭으로 닫힌다 */
function Popover({ item, onClose, onJump }: { item: OverviewItem; onClose: () => void; onJump: () => void }) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      // 포커스를 팝오버 안에서만 돌린다
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((el) => !el.hasAttribute("disabled"));
      if (f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const kind = item.kind ?? "image";
  return createPortal(
    <div className={s.backdrop} onClick={onClose}>
      <div ref={panel} className={s.pop} data-kind={kind} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
        <div className={s.popHead}>
          <span className={s.popKind} data-kind={kind}>
            <KindIcon kind={kind} />
            {OVERVIEW_KIND_LABEL[kind]}
          </span>
          <h2 id={titleId} className={s.popTitle}>{item.title}</h2>
          <button ref={closeBtn} type="button" className={s.popClose} onClick={onClose} aria-label="닫기">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path d="M2.5 2.5l9 9M11.5 2.5l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className={s.popBody}>
          {kind === "prototype" && item.embed ? (
            <div className={s.popEmbed}>
              <EmbedBlock name={item.embed} />
            </div>
          ) : item.src ? (
            <figure className={s.popFigure}>
              <Image
                src={item.src}
                alt={item.alt ?? ""}
                width={1600}
                height={1000}
                sizes="(max-width: 960px) 100vw, 880px"
                className={s.popImg}
                unoptimized={kind === "gif"}
                priority
              />
              {item.caption && <figcaption className={s.popCaption}>{item.caption}</figcaption>}
            </figure>
          ) : null}
        </div>
        <div className={s.popFoot}>
          {item.sectionTitle && <span className={s.popWhere}>본문 · {item.sectionTitle}</span>}
          <button type="button" className={s.popJump} onClick={onJump}>
            본문에서 보기 <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
