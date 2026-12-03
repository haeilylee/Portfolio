"use client";
/* eslint-disable @next/next/no-img-element */

/**
 * 시나리오 카드 공통 부품: 재생 훅(usePlayer), 폰 프레임, 하단 바(Figma 쇼케이스 그대로), 화면 감지 훅
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CardLayer, Column, Step } from "@/data/shinhan-scenarios";
import { Clock, PhoneRunner, SLOW, VIEW_H, VIEW_W, allImages, src, stepDurations } from "./engine";

export const PHONE = { w: 375, h: 812, border: 4, radius: 24 };
const INNER_W = PHONE.w - PHONE.border * 2; // 367
const INNER_H = PHONE.h - PHONE.border * 2; // 804
const VIEW_SCALE = Math.max(INNER_W / VIEW_W, INNER_H / VIEW_H);
/** 카드 배경: Figma 쇼케이스 배경(#a1a1a1)에 열마다 5% 어둡게 깐 색 */
export const CARD_BG = "#999999";
/** Figma 쇼케이스 한 열 */
export const COL_W = 528;
export const BAR_H = 148;
export { SLOW };

/* ───────────────────────── 재생 훅 ───────────────────────── */

export type PlayerApi = {
  durs: number[];
  /** 지금 단계와 단계 안 진행률(0~1) */
  progress: () => { step: number; p: number };
  /** 시계가 흐를 때마다(단계가 바뀔 때도) 부른다. 해제 함수를 돌려준다 */
  onFrame: (fn: () => void) => () => void;
  /** i단계로 건너뛰기 */
  jumpTo: (i: number) => void;
};

type PlayerOpts = {
  /** 화면 가까이 왔다: 첫 화면을 그려 둔다 */
  near: boolean;
  /** 시간이 흐른다 */
  play: boolean;
  /** 마지막 단계 다음에 처음으로 돌아가 반복 */
  loop: boolean;
  /** 값이 바뀌면 처음 화면으로 되돌린다(다음 재생은 1단계부터) */
  resetKey: number;
  /** 단계 사이 꺼진 화면에 시간·상황 타이틀을 띄운다 */
  titleCards?: boolean;
  onEnd?: () => void;
};

function titleCardEl(col: Column, step: Step) {
  const wrap = document.createElement("div");
  Object.assign(wrap.style, { display: "flex", flexDirection: "column", alignItems: "center", color: "#fff", textAlign: "center", wordBreak: "keep-all" });
  const scene = document.createElement("div");
  scene.textContent = col.title;
  Object.assign(scene.style, { fontSize: "15px", fontWeight: "600", opacity: "0.5", letterSpacing: "-0.3px" });
  const time = document.createElement("div");
  time.textContent = step.time;
  Object.assign(time.style, { marginTop: "14px", fontSize: "64px", fontWeight: "700", lineHeight: "1", letterSpacing: "-2px", fontVariantNumeric: "tabular-nums" });
  const label = document.createElement("div");
  label.textContent = step.label;
  Object.assign(label.style, { marginTop: "14px", fontSize: "21px", fontWeight: "600", letterSpacing: "-0.5px", opacity: "0.9" });
  wrap.append(scene, time, label);
  return wrap;
}

export function usePlayer(col: Column, o: PlayerOpts) {
  const vpRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const live = useRef(o);
  live.current = o;
  const durs = useMemo(() => stepDurations(col, !!o.titleCards), [col, o.titleCards]);
  const [st] = useState(() => ({ clock: null as Clock | null, runner: null as PhoneRunner | null, armed: false, step: 0, at: 0, key: o.resetKey, jump: 0 }));
  const [listeners] = useState(() => new Set<() => void>());
  const notify = useCallback(() => listeners.forEach((fn) => fn()), [listeners]);

  const setStepNow = useCallback(
    (i: number) => {
      st.step = i;
      st.at = st.clock?.t ?? 0;
      setStep(i);
      notify();
    },
    [st, notify],
  );

  const fresh = useCallback(() => {
    st.runner?.destroy();
    const runner = new PhoneRunner(vpRef.current!, st.clock!, col, {
      onStep: setStepNow,
      onEnd: () => live.current.onEnd?.(),
      titleCard: live.current.titleCards ? (s) => titleCardEl(col, s) : undefined,
    });
    st.runner = runner;
    return runner;
  }, [st, col, setStepNow]);

  // 시계
  useEffect(() => {
    const clock = new Clock();
    clock.roots = [vpRef.current!];
    clock.onTick(notify);
    st.clock = clock;
    return () => {
      st.runner?.destroy();
      st.runner = null;
      st.armed = false;
      clock.destroy();
      st.clock = null;
    };
  }, [st, notify]);

  // 가까워지면 첫 화면을 그려 둔다
  useEffect(() => {
    if (o.near && st.clock && !st.runner) fresh().prime(0, false);
  }, [o.near, st, fresh]);

  // 처음으로 되돌리기(캐러셀에서 이 카드로 다시 올 때)
  useEffect(() => {
    if (st.key === o.resetKey) return;
    st.key = o.resetKey;
    st.armed = false;
    st.jump++;
    if (st.runner && st.clock) fresh().prime(0, false);
    setStepNow(0);
  }, [o.resetKey, st, fresh, setStepNow]);

  // 재생·멈춤
  useEffect(() => {
    const clock = st.clock;
    if (!clock) return;
    if (o.play && !st.armed) {
      if (!st.runner) fresh().prime(0, false);
      st.armed = true;
      setStepNow(0);
      void st.runner!.run(0, { loop: live.current.loop, cutFirst: !!live.current.titleCards });
    }
    clock.setPlaying(o.play);
  }, [o.play, o.resetKey, st, fresh, setStepNow]);

  const jumpTo = useCallback(
    (i: number) => {
      void (async () => {
        if (!st.clock) return;
        const token = ++st.jump;
        setStepNow(i);
        const old = st.runner;
        if (old && st.armed && !old.dead) await old.blackout(180);
        if (token !== st.jump || !st.clock) return;
        const runner = fresh();
        runner.prime(i, true);
        st.armed = true;
        void runner.run(i, { loop: live.current.loop, cutFirst: true });
      })();
    },
    [st, fresh, setStepNow],
  );

  const api = useMemo<PlayerApi>(
    () => ({
      durs,
      progress: () => ({ step: st.step, p: Math.max(0, Math.min(1, ((st.clock?.t ?? 0) - st.at) / (durs[st.step] || 1))) }),
      onFrame: (fn) => {
        listeners.add(fn);
        fn();
        return () => {
          listeners.delete(fn);
        };
      },
      jumpTo,
    }),
    [durs, st, listeners, jumpTo],
  );

  return { vpRef, step, api };
}

/** 진행률을 DOM에 바로 그린다(매 프레임 React 렌더 없이) */
export function useFrame(api: PlayerApi, draw: () => void) {
  const ref = useRef(draw);
  ref.current = draw;
  useEffect(() => api.onFrame(() => ref.current()), [api]);
  useLayoutEffect(() => ref.current());
}

/* ───────────────────────── 화면 감지 ───────────────────────── */

/** 캐러셀 전체: 가까워짐(이미지 미리 받기) · 보임 · 탭 활성 · 움직임 줄이기 */
export function useStage(ref: React.RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [docVisible, setDocVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pre = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        for (const u of allImages()) {
          const i = new Image();
          i.decoding = "async";
          i.src = u;
        }
        pre.disconnect();
      },
      { rootMargin: "800px 0px" },
    );
    pre.observe(el);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    const onVis = () => setDocVisible(!document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => {
      pre.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref]);
  return { near, visible, docVisible, reduced };
}

export function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export function useViewportH() {
  const [h, setH] = useState(900);
  useEffect(() => {
    const f = () => setH(window.innerHeight);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return h;
}

/* ───────────────────────── 그리기 부품 ───────────────────────── */

/** 디자인 단위(px) 상자를 주어진 너비로 줄여 그린다 */
export function Scaled({ w, h, width, children, style }: { w: number; h: number; width: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const s = width > 0 ? width / w : 0;
  // 너비를 재기 전에도 안쪽을 그려 둔다(재생기가 붙을 자리가 먼저 있어야 한다)
  return (
    <div style={{ position: "relative", width: width || "100%", aspectRatio: `${w} / ${h}`, ...style }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: `scale(${s})`, transformOrigin: "0 0", visibility: s > 0 ? undefined : "hidden" }}>{children}</div>
    </div>
  );
}

/** 폰 프레임(375×812). vpRef 안에 재생기가 화면을 그린다 */
export function Phone({ x, y, vpRef, children }: { x: number; y: number; vpRef: React.Ref<HTMLDivElement>; children?: React.ReactNode }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: PHONE.w,
        height: PHONE.h,
        boxSizing: "border-box",
        background: "#fff",
        border: `${PHONE.border}px solid #999ea4`,
        borderRadius: PHONE.radius,
        overflow: "hidden",
        isolation: "isolate",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: INNER_W, height: INNER_H, overflow: "hidden", borderRadius: PHONE.radius - PHONE.border }}>
        <div ref={vpRef} style={{ position: "absolute", left: (INNER_W - VIEW_W * VIEW_SCALE) / 2, top: 0, width: VIEW_W, height: VIEW_H, transform: `scale(${VIEW_SCALE})`, transformOrigin: "0 0" }} />
        {children}
      </div>
    </div>
  );
}

/** 움직임 줄이기 설정일 때: 눌러야 재생 */
export function PlayOverlay({ onPlay }: { onPlay: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onPlay();
      }}
      aria-label="재생"
      style={{ position: "absolute", inset: 0, border: "none", background: "rgba(0,0,0,0.25)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <span style={{ width: 88, height: 88, borderRadius: "50%", background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <PlayIcon size={34} />
      </span>
    </button>
  );
}

export function PlayIcon({ size = 14, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill={color} />
    </svg>
  );
}

export function PauseIcon({ size = 14, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="5.5" y="4" width="4.6" height="16" rx="1.2" fill={color} />
      <rect x="13.9" y="4" width="4.6" height="16" rx="1.2" fill={color} />
    </svg>
  );
}

export function Chevron({ dir, size = 18, color = "#111" }: { dir: "left" | "right"; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ transform: dir === "left" ? "scaleX(-1)" : undefined }}>
      <path d="M9 5l7 7-7 7" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function renderDesc(desc: string) {
  return desc.split("\n").map((line, li) => (
    <React.Fragment key={li}>
      {li > 0 && <br />}
      {line.split("**").map((part, pi) =>
        pi % 2 === 1 ? (
          <span key={pi} style={{ fontWeight: 700, color: "#000a2c" }}>
            {part}
          </span>
        ) : (
          <React.Fragment key={pi}>{part}</React.Fragment>
        ),
      )}
    </React.Fragment>
  ));
}

function CardLayerView({ layer }: { layer: CardLayer }) {
  if (layer.kind === "hl") {
    return <div style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, background: "rgba(114,162,255,0.35)" }} />;
  }
  if (layer.kind === "img") {
    return <img src={src(layer.src)} alt="" loading="lazy" style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, objectFit: "cover", borderRadius: layer.r ?? 0, maxWidth: "none" }} />;
  }
  return (
    <div style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, borderRadius: layer.r ?? 0, overflow: "hidden", boxShadow: "0 0 12.298px rgba(0,0,0,0.25)" }}>
      <img src={src(layer.src)} alt="" loading="lazy" style={{ position: "absolute", left: `${layer.img.l}%`, top: `${layer.img.t}%`, width: `${layer.img.w}%`, height: `${layer.img.h}%`, maxWidth: "none" }} />
    </div>
  );
}

/** Figma 쇼케이스 하단 바(528×148): 사진 · 배지 · 제목 · 설명 · 근거 카드 */
export function IdentityBar({ col, x = 0, y, radius, bg = "#8e8e93" }: { col: Column; x?: number; y: number; radius?: number | string; bg?: string }) {
  const dy = col.rowTop - 963; // Figma 쇼케이스에서 하단 바 윗변이 963
  const right = col.rowX + 65 + 10.111 + 170.444;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: COL_W, height: BAR_H, background: bg, borderRadius: radius, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: col.rowX, top: dy, height: 65, display: "flex", alignItems: "center", gap: 10.111 }}>
        <img src={src(col.photo)} alt="" loading="lazy" style={{ width: 65, height: 65, borderRadius: 11.556, objectFit: "cover", flexShrink: 0 }} />
        <div style={{ width: 170.444, display: "flex", flexDirection: "column", gap: 4.333, fontWeight: 600, lineHeight: 1.3 }}>
          <p style={{ margin: 0, fontSize: 18.778, letterSpacing: "-0.3756px", color: "#111827", opacity: 0.5 }}>{col.badge}</p>
          <p style={{ margin: 0, fontSize: col.titleSize, letterSpacing: `${col.titleTracking}px`, color: "#000a2c" }}>{col.title}</p>
        </div>
      </div>
      <div style={{ position: "absolute", left: right, top: dy, width: 240 }}>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.35, letterSpacing: "-0.13px", color: "#646d7a", whiteSpace: "nowrap", fontWeight: 400 }}>{renderDesc(col.desc)}</p>
        <div style={{ position: "absolute", left: 0, top: col.card.mt, width: 240, height: col.card.h, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 248, height: 156, background: "#e5e7eb", borderRadius: "0 0 16px 16px" }} />
          {col.card.layers.map((l, i) => (
            <CardLayerView key={i} layer={l} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** 글자가 바뀐 자리만 아래에서 굴러 올라온다(시계 숫자처럼) */
export function RollingText({ text, style }: { text: string; style?: React.CSSProperties }) {
  const prev = useRef(text);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  useLayoutEffect(() => {
    const old = prev.current;
    if (old === text) return;
    prev.current = text;
    let k = 0;
    Array.from(text).forEach((ch, i) => {
      if (Array.from(old)[i] === ch) return;
      refs.current[i]?.animate([{ transform: "translateY(0.7em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: k++ * 60, easing: SLOW, fill: "backwards" });
    });
  }, [text]);
  return (
    <span style={{ display: "inline-flex", overflow: "hidden", verticalAlign: "bottom", ...style }}>
      {Array.from(text).map((ch, i) => (
        <span key={i} ref={(el) => { refs.current[i] = el; }} style={{ display: "inline-block", whiteSpace: "pre" }}>
          {ch}
        </span>
      ))}
    </span>
  );
}

/** 바뀔 때마다 살짝 떠오르며 나타나는 블록 */
export function Reveal({ k, children, style, delay = 0 }: { k: string | number; children: React.ReactNode; style?: React.CSSProperties; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay, easing: SLOW, fill: "backwards" });
  }, [k, delay]);
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  );
}

/** 좌우 화살표 버튼 */
export function ArrowButton({ dir, onClick, style, label }: { dir: "left" | "right"; onClick: () => void; style?: React.CSSProperties; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        width: 40,
        height: 40,
        borderRadius: "50%",
        border: "1px solid rgba(0,0,0,0.06)",
        background: "rgba(255,255,255,0.94)",
        boxShadow: "0 4px 14px rgba(0,0,0,0.14)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        padding: 0,
        ...style,
      }}
    >
      <Chevron dir={dir} />
    </button>
  );
}

/** 가로 스와이프(터치·드래그)로 넘기기 */
export function useSwipe(onSwipe: (dir: -1 | 1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  return {
    moved,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        start.current = { x: e.clientX, y: e.clientY };
        moved.current = false;
      },
      onPointerUp: (e: React.PointerEvent) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          moved.current = true;
          onSwipe(dx < 0 ? 1 : -1);
        }
      },
      onPointerCancel: () => {
        start.current = null;
      },
    },
  };
}
