"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { COLUMNS, SCREENS, SCENARIO_IMG_BASE, type Act, type CardLayer, type Column, type Step } from "@/data/shinhan-scenarios";

/**
 * 신한투자증권 · 세 가지 시나리오 프로토타입 쇼케이스
 *  - Figma 쇼케이스(2001:11941, 1644×1111) 레이아웃을 그대로 그리고, 글 너비에 맞춰 통째로 축소한다.
 *  - 폰 3대가 각자 시나리오의 Figma 프로토타입 연결(탭·전환·스크롤·오버레이)을 동시에 자동 재생하고, 단계마다 위 자막이 바뀐다.
 *  - 화면에 보일 때만 재생하고, 클릭하면 크게 본다(같은 재생을 이어서 보여준다).
 *  - 데이터·자막: src/data/shinhan-scenarios.ts
 */

const STAGE_W = 1644;
const STAGE_H = 1111;
const COL_W = 528;
const COL_STEP = 558; // 열 너비 528 + 간격 30
const PHONE = { x: 76.5, y: 125, w: 375, h: 812, border: 4, radius: 24 };
const VIEW_W = 360; // Figma 프레임 가로
const VIEW_H = 780; // 기기 화면 세로
const INNER_W = PHONE.w - PHONE.border * 2; // 367
const INNER_H = PHONE.h - PHONE.border * 2; // 804
const VIEW_SCALE = Math.max(INNER_W / VIEW_W, INNER_H / VIEW_H);

const EASE_OUT = "cubic-bezier(0, 0, 0.58, 1)";
const SLOW = "cubic-bezier(0.16, 1, 0.3, 1)"; // Figma SLOW(스프링) 근사
const SCROLL_EASE = "cubic-bezier(0.45, 0.05, 0.25, 1)";

const src = (name: string) => `${SCENARIO_IMG_BASE}/${name}.webp`;

/* ───────────────────────── 재생 시계 ─────────────────────────
 * 화면에 보일 때만 흐르는 시계. 기다리기(sleep)와 진행 중인 애니메이션을 함께 멈추고 이어 간다. */
class Clock {
  playing = false;
  dead = false;
  roots: HTMLElement[] = [];
  private t = 0;
  private last = 0;
  private raf = 0;
  private waiters: { at: number; res: () => void }[] = [];

  setPlaying(p: boolean) {
    if (this.dead || p === this.playing) return;
    this.playing = p;
    for (const r of this.roots) for (const a of r.getAnimations({ subtree: true })) (p ? a.play() : a.pause());
    if (p) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.tick);
    } else cancelAnimationFrame(this.raf);
  }

  private tick = (now: number) => {
    if (!this.playing || this.dead) return;
    const dt = this.last ? Math.min(now - this.last, 64) : 0;
    this.last = now;
    this.t += dt;
    if (this.waiters.some((w) => w.at <= this.t)) {
      const due = this.waiters.filter((w) => w.at <= this.t);
      this.waiters = this.waiters.filter((w) => w.at > this.t);
      due.forEach((w) => w.res());
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  sleep(ms: number) {
    return new Promise<void>((res) => this.waiters.push({ at: this.t + ms, res }));
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    const w = this.waiters;
    this.waiters = [];
    w.forEach((x) => x.res());
  }
}

/* ───────────────────────── 폰 한 대의 재생기 ───────────────────────── */
const CANCEL = Symbol("cancel");

type Layer = { id: string; el: HTMLDivElement; content: HTMLDivElement; y: number };
type Overlay = { el: HTMLDivElement; backdrop?: HTMLDivElement; top: number; h: number; mode: "up" | "fade" };

function div(style: Partial<CSSStyleDeclaration>) {
  const d = document.createElement("div");
  Object.assign(d.style, style);
  return d;
}

function img(id: string, w: number, h: number) {
  const i = document.createElement("img");
  i.src = src(id);
  i.alt = "";
  i.draggable = false;
  i.decoding = "async";
  Object.assign(i.style, { position: "absolute", left: "0", top: "0", width: `${w}px`, height: `${h}px`, maxWidth: "none", display: "block", pointerEvents: "none", userSelect: "none" });
  return i;
}

async function ready(el: HTMLElement) {
  await Promise.all(Array.from(el.querySelectorAll("img")).map((i) => i.decode().catch(() => undefined)));
}

class PhoneRunner {
  dead = false;
  private layers: Layer[] = [];
  private overlay: Overlay | null = null;
  private dark = false;
  private screens: HTMLDivElement;
  private overlays: HTMLDivElement;
  private taps: HTMLDivElement;
  private black: HTMLDivElement;

  constructor(private root: HTMLDivElement, private clock: Clock, private col: Column, private onStep: (i: number) => void) {
    root.replaceChildren();
    this.screens = div({ position: "absolute", inset: "0" });
    this.overlays = div({ position: "absolute", inset: "0", pointerEvents: "none" });
    this.taps = div({ position: "absolute", inset: "0", pointerEvents: "none" });
    this.black = div({ position: "absolute", inset: "0", background: "#000", opacity: "0", pointerEvents: "none" });
    root.append(this.screens, this.overlays, this.taps, this.black);
  }

  /** 재생 전 첫 화면 */
  prime() {
    const first = this.col.steps[0].start;
    if (first) this.replaceWith(this.makeLayer(first, 0));
  }

  destroy() {
    this.dead = true;
    for (const a of this.root.getAnimations({ subtree: true })) a.cancel();
    this.root.replaceChildren();
  }

  async run() {
    const steps = this.col.steps;
    let first = true;
    try {
      for (;;) {
        for (let i = 0; i < steps.length; i++) {
          const s = steps[i];
          if (s.start && !(first && i === 0)) await this.cut(s.start, () => this.onStep(i));
          else this.onStep(i);
          first = false;
          for (const act of s.acts) await this.exec(act);
        }
      }
    } catch (e) {
      if (e !== CANCEL) console.error(e);
    }
  }

  private check() {
    if (this.dead || this.clock.dead) throw CANCEL;
  }

  private async wait(ms: number) {
    await this.clock.sleep(ms);
    this.check();
  }

  private anim(el: HTMLElement, kf: Keyframe[], opts: KeyframeAnimationOptions) {
    const a = el.animate(kf, opts);
    if (!this.clock.playing) a.pause();
    return a;
  }

  private async play(el: HTMLElement, kf: Keyframe[], opts: KeyframeAnimationOptions) {
    await this.anim(el, kf, opts).finished.catch(() => undefined);
    this.check();
  }

  private get cur() {
    return this.layers[this.layers.length - 1];
  }

  private makeLayer(id: string, y: number): Layer {
    const meta = SCREENS[id];
    const el = div({ position: "absolute", inset: "0", overflow: "hidden", background: "#fff" });
    const content = div({ position: "absolute", left: "0", top: "0", width: `${VIEW_W}px`, height: `${meta.h}px`, transform: `translate3d(0, ${-y}px, 0)` });
    content.append(img(id, VIEW_W, meta.h));
    el.append(content);
    // 스크롤해도 제자리인 영역: 같은 이미지를 그 영역만 잘라 위에 고정
    for (const [fx, fy, fw, fh] of meta.fixed ?? []) {
      const box = div({ position: "absolute", left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px`, overflow: "hidden" });
      const im = img(id, VIEW_W, meta.h);
      Object.assign(im.style, { left: `${-fx}px`, top: `${-fy}px` });
      box.append(im);
      el.append(box);
    }
    return { id, el, content, y };
  }

  private replaceWith(layer: Layer) {
    this.screens.replaceChildren(layer.el);
    this.layers = [layer];
  }

  private clearOverlay() {
    this.overlays.replaceChildren();
    this.overlay = null;
  }

  private async fadeBlack(to: number, ms: number) {
    const from = Number(this.black.style.opacity || 0);
    this.black.style.opacity = String(to);
    await this.play(this.black, [{ opacity: from }, { opacity: to }], { duration: ms, easing: "ease-in-out" });
  }

  /** 단계 전환(시간 경과): 화면이 꺼졌다가 새 화면으로 켜진다 */
  private async cut(id: string, onSwap: () => void) {
    if (!this.dark) await this.fadeBlack(1, 320);
    this.clearOverlay();
    const layer = this.makeLayer(id, 0);
    this.replaceWith(layer);
    await ready(layer.el);
    this.check();
    onSwap();
    await this.wait(160);
    await this.fadeBlack(0, 420);
    this.dark = false;
  }

  private async exec(act: Act) {
    this.check();
    switch (act[0]) {
      case "wait":
        return this.wait(act[1]);
      case "tap":
        return this.tap(act[1], act[2]);
      case "go":
        return this.go(act[1], act[2] ?? "dissolve", act[3] ?? 300);
      case "scroll":
        return this.scroll(act[1], act[2] ?? 1200);
      case "overlay":
        return this.openOverlay(act[1], act[2], act[3] ?? 300);
      case "close":
        return this.closeOverlay(act[1] ?? 300);
      case "swap":
        return this.swap(act[1], act[2], act[3], act[4], act[5]);
      case "sheet":
        return this.sheet(act[1], act[2], act[3]);
      case "sleep":
        await this.fadeBlack(1, act[1] ?? 800);
        this.dark = true;
        return;
    }
  }

  private async tap(x: number, y: number) {
    const vy = this.overlay ? y + this.overlay.top : y - (this.cur?.y ?? 0);
    const size = 40;
    const dot = div({
      position: "absolute",
      left: `${x - size / 2}px`,
      top: `${vy - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: "50%",
      background: "rgba(30, 32, 38, 0.28)",
      boxShadow: "0 0 0 2px rgba(255,255,255,0.9), 0 2px 10px rgba(0,0,0,0.2)",
    });
    this.taps.append(dot);
    const a = this.anim(
      dot,
      [
        { opacity: 0, transform: "scale(1.35)" },
        { opacity: 1, transform: "scale(1)", offset: 0.3 },
        { opacity: 1, transform: "scale(0.82)", offset: 0.5 },
        { opacity: 0, transform: "scale(1.2)" },
      ],
      { duration: 760, easing: "ease-out" },
    );
    a.finished.then(() => dot.remove()).catch(() => dot.remove());
    await this.wait(360); // 누르는 순간에 다음 동작
  }

  private async go(id: string, tr: "dissolve" | "instant", ms: number) {
    if (this.overlay) this.clearOverlay();
    const next = this.makeLayer(id, 0);
    if (tr === "instant") {
      this.replaceWith(next);
      await ready(next.el);
      this.check();
      return;
    }
    next.el.style.opacity = "0";
    this.screens.append(next.el);
    this.layers.push(next);
    await ready(next.el);
    this.check();
    next.el.style.opacity = "1";
    await this.play(next.el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE_OUT });
    this.replaceWith(next);
  }

  private async scroll(y: number, ms: number) {
    const L = this.cur;
    const max = Math.max(0, SCREENS[L.id].h - VIEW_H);
    const to = Math.min(Math.max(0, y), max);
    const from = L.y;
    L.content.style.transform = `translate3d(0, ${-to}px, 0)`;
    L.y = to;
    await this.play(L.content, [{ transform: `translate3d(0, ${-from}px, 0)` }, { transform: `translate3d(0, ${-to}px, 0)` }], { duration: ms, easing: SCROLL_EASE });
  }

  private async openOverlay(id: string, mode: "up" | "fade", ms: number) {
    const h = SCREENS[id].h;
    const top = mode === "up" ? VIEW_H - h : 0;
    const el = div({ position: "absolute", left: "0", top: `${top}px`, width: `${VIEW_W}px`, height: `${h}px`, overflow: "hidden" });
    el.append(img(id, VIEW_W, h));
    let backdrop: HTMLDivElement | undefined;
    if (mode === "up") {
      backdrop = div({ position: "absolute", inset: "0", background: "rgba(0,0,0,0.4)" });
      this.overlays.append(backdrop);
    }
    el.style.opacity = "0";
    this.overlays.append(el);
    this.overlay = { el, backdrop, top, h, mode };
    await ready(el);
    this.check();
    el.style.opacity = "1";
    if (mode === "up") {
      await Promise.all([
        this.play(backdrop!, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-out" }),
        this.play(el, [{ transform: `translateY(${h}px)` }, { transform: "translateY(0)" }], { duration: ms, easing: ms > 400 ? SLOW : EASE_OUT }),
      ]);
    } else {
      await this.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: EASE_OUT });
    }
  }

  private async closeOverlay(ms: number) {
    const o = this.overlay;
    if (!o) return;
    if (o.mode === "up") {
      o.el.style.transform = `translateY(${o.h}px)`;
      if (o.backdrop) o.backdrop.style.opacity = "0";
      await Promise.all([
        o.backdrop ? this.play(o.backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-in" }) : Promise.resolve(),
        this.play(o.el, [{ transform: "translateY(0)" }, { transform: `translateY(${o.h}px)` }], { duration: ms, easing: "cubic-bezier(0.4, 0, 1, 1)" }),
      ]);
    } else {
      o.el.style.opacity = "0";
      await this.play(o.el, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-in" });
    }
    this.clearOverlay();
  }

  private async swap(id: string, x: number, y: number, w: number, h: number) {
    const L = this.cur;
    const im = img(id, w, h);
    Object.assign(im.style, { left: `${x}px`, top: `${y}px` });
    L.content.append(im);
    await ready(im.parentElement as HTMLElement);
    this.check();
    await this.play(im, [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 220, easing: SLOW });
  }

  /** SMART_ANIMATE 바텀시트: 목적지 화면에서 시트 영역만 잘라 아래에서 밀어 올린 뒤 목적지 화면으로 바꾼다 */
  private async sheet(id: string, top: number, ms: number) {
    const meta = SCREENS[id];
    const box = div({ position: "absolute", left: "0", top: `${top}px`, width: `${VIEW_W}px`, height: `${meta.h - top}px`, overflow: "hidden" });
    const im = img(id, VIEW_W, meta.h);
    im.style.top = `${-top}px`;
    box.append(im);
    box.style.transform = `translateY(${VIEW_H - top}px)`;
    this.cur.el.append(box);
    await ready(box);
    this.check();
    box.style.transform = "translateY(0)";
    await this.play(box, [{ transform: `translateY(${VIEW_H - top}px)` }, { transform: "translateY(0)" }], { duration: ms, easing: SLOW });
    const next = this.makeLayer(id, 0);
    await ready(next.el);
    this.check();
    this.replaceWith(next);
  }
}

/* ───────────────────────── 화면 ───────────────────────── */

function allImages() {
  const ids = new Set<string>();
  for (const col of COLUMNS) {
    for (const s of col.steps) {
      if (s.start) ids.add(s.start);
      for (const a of s.acts) if (a[0] === "go" || a[0] === "overlay" || a[0] === "sheet" || a[0] === "swap") ids.add(a[1]);
    }
  }
  return Array.from(ids).map(src);
}

function renderDesc(desc: string) {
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

function Caption({ step, x }: { step: Step; x: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: SLOW });
  }, [step]);
  return (
    <div ref={ref} style={{ position: "absolute", left: x + 80.5, top: 28, width: 365, wordBreak: "keep-all" }}>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4, letterSpacing: "-0.308px", color: "rgba(255,255,255,0.5)", fontWeight: 400 }}>
        {step.time}
        <span style={{ color: "#fff" }}> {step.label}</span>
      </p>
      <p style={{ margin: "5px 0 0", fontSize: 18, lineHeight: 1.4, letterSpacing: "-0.396px", color: "#fff", fontWeight: 500 }}>
        {step.lines[0]}
        <br />
        {step.lines[1]}
      </p>
    </div>
  );
}

function CardLayerView({ layer }: { layer: CardLayer }) {
  if (layer.kind === "hl") {
    return <div style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, background: "rgba(114,162,255,0.35)" }} />;
  }
  if (layer.kind === "img") {
    return (
      <img src={src(layer.src)} alt="" loading="lazy" style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, objectFit: "cover", borderRadius: layer.r ?? 0, maxWidth: "none" }} />
    );
  }
  return (
    <div style={{ position: "absolute", left: layer.x, top: layer.y, width: layer.w, height: layer.h, borderRadius: layer.r ?? 0, overflow: "hidden", boxShadow: "0 0 12.298px rgba(0,0,0,0.25)" }}>
      <img
        src={src(layer.src)}
        alt=""
        loading="lazy"
        style={{ position: "absolute", left: `${layer.img.l}%`, top: `${layer.img.t}%`, width: `${layer.img.w}%`, height: `${layer.img.h}%`, maxWidth: "none" }}
      />
    </div>
  );
}

function ColumnView({ col, index, step, vpRef }: { col: Column; index: number; step: number; vpRef: (el: HTMLDivElement | null) => void }) {
  const x = index * COL_STEP;
  const right = col.rowX + 65 + 10.111 + 170.444;
  return (
    <>
      <div style={{ position: "absolute", left: x, top: 0, width: COL_W, height: STAGE_H, background: "rgba(0,0,0,0.05)" }} />

      <Caption step={col.steps[step]} x={x} />

      {/* 폰 */}
      <div
        style={{
          position: "absolute",
          left: x + PHONE.x,
          top: PHONE.y,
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
          <div
            ref={vpRef}
            style={{ position: "absolute", left: (INNER_W - VIEW_W * VIEW_SCALE) / 2, top: 0, width: VIEW_W, height: VIEW_H, transform: `scale(${VIEW_SCALE})`, transformOrigin: "0 0" }}
          />
        </div>
      </div>

      {/* 하단 바 */}
      <div style={{ position: "absolute", left: x, top: 963, width: 526, height: 148, background: "#8e8e93" }} />
      <div style={{ position: "absolute", left: x + col.rowX, top: col.rowTop, height: 65, display: "flex", alignItems: "center", gap: 10.111 }}>
        <img src={src(col.photo)} alt="" loading="lazy" style={{ width: 65, height: 65, borderRadius: 11.556, objectFit: "cover", flexShrink: 0 }} />
        <div style={{ width: 170.444, display: "flex", flexDirection: "column", gap: 4.333, fontWeight: 600, lineHeight: 1.3 }}>
          <p style={{ margin: 0, fontSize: 18.778, letterSpacing: "-0.3756px", color: "#111827", opacity: 0.5 }}>{col.badge}</p>
          <p style={{ margin: 0, fontSize: col.titleSize, letterSpacing: `${col.titleTracking}px`, color: "#000a2c" }}>{col.title}</p>
        </div>
      </div>
      <div style={{ position: "absolute", left: x + right, top: col.rowTop, width: 240 }}>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.35, letterSpacing: "-0.13px", color: "#646d7a", whiteSpace: "nowrap", fontWeight: 400 }}>{renderDesc(col.desc)}</p>
        <div style={{ position: "absolute", left: 0, top: col.card.mt, width: 240, height: col.card.h, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 248, height: 156, background: "#e5e7eb", borderRadius: "0 0 16px 16px" }} />
          {col.card.layers.map((l, i) => (
            <CardLayerView key={i} layer={l} />
          ))}
        </div>
      </div>
    </>
  );
}

export default function ScenarioShowcase() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const vpRefs = useRef<(HTMLDivElement | null)[]>([]);
  const clockRef = useRef<Clock | null>(null);
  const startRef = useRef<() => void>(() => undefined);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [hover, setHover] = useState(false);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [steps, setSteps] = useState<number[]>(() => COLUMNS.map(() => 0));

  // 글 너비에 맞춰 축소
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 재생기: 화면에 보일 때만 재생
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const clock = new Clock();
    clockRef.current = clock;
    const runners = COLUMNS.map(
      (col, i) =>
        new PhoneRunner(vpRefs.current[i]!, clock, col, (s) =>
          setSteps((prev) => {
            if (prev[i] === s) return prev;
            const next = prev.slice();
            next[i] = s;
            return next;
          }),
        ),
    );
    clock.roots = vpRefs.current.filter(Boolean) as HTMLElement[];

    let primed = false;
    const prime = () => {
      if (primed) return;
      primed = true;
      runners.forEach((r) => r.prime());
    };
    let started = false;
    let visible = false;
    const start = () => {
      prime();
      if (!started) {
        started = true;
        runners.forEach((r) => void r.run());
      }
      clock.setPlaying(visible && !document.hidden);
    };
    startRef.current = () => {
      visible = true;
      start();
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let preloaded = false;
    const preload = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !preloaded) {
          preloaded = true;
          prime(); // 가까워지면 첫 화면부터 그려 두고 나머지 화면을 미리 받는다
          for (const u of allImages()) {
            const i = new Image();
            i.decoding = "async";
            i.src = u;
          }
          preload.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    preload.observe(wrap);

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !reduced) start();
        else clock.setPlaying(visible && started && !document.hidden);
      },
      { threshold: 0.25 },
    );
    io.observe(wrap);
    const onVis = () => clock.setPlaying(visible && started && !document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      io.disconnect();
      preload.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      runners.forEach((r) => r.destroy());
      clock.destroy();
    };
  }, []);

  // 크게 보기
  useEffect(() => {
    if (!zoom) return;
    startRef.current(); // 움직임 줄이기 설정이어도 크게 보면 재생
    const measure = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    measure();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
    };
    window.addEventListener("resize", measure);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [zoom]);

  const scale = zoom && viewport.w ? Math.min((viewport.w - 48) / STAGE_W, (viewport.h - 112) / STAGE_H) : width / STAGE_W;

  return (
    <figure style={{ margin: "32px 0" }}>
      <div ref={wrapRef} style={{ position: "relative", width: "100%", aspectRatio: `${STAGE_W} / ${STAGE_H}` }}>
        <div
          role="button"
          tabIndex={0}
          aria-label={zoom ? "크게 보기 닫기" : "세 가지 시나리오 프로토타입 크게 보기"}
          onClick={() => setZoom((z) => !z)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setZoom((z) => !z);
            }
          }}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          style={
            zoom
              ? { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out", outline: "none" }
              : { position: "absolute", inset: 0, cursor: "zoom-in", borderRadius: 10, overflow: "hidden", outline: "none" }
          }
        >
          <div style={{ position: "relative", width: STAGE_W * scale, height: STAGE_H * scale, overflow: "hidden", borderRadius: zoom ? 8 : 0, boxShadow: zoom ? "0 20px 60px rgba(0,0,0,0.5)" : undefined, flexShrink: 0 }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: "0 0", background: "#a1a1a1" }}>
              {COLUMNS.map((col, i) => (
                <ColumnView
                  key={col.key}
                  col={col}
                  index={i}
                  step={steps[i]}
                  vpRef={(el) => {
                    vpRefs.current[i] = el;
                  }}
                />
              ))}
            </div>
            {!zoom && (
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  right: 10,
                  top: 10,
                  padding: "5px 10px",
                  borderRadius: 999,
                  background: "rgba(0,0,0,0.38)",
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                  opacity: hover ? 1 : 0,
                  transition: "opacity 0.2s ease",
                  pointerEvents: "none",
                }}
              >
                크게 보기
              </span>
            )}
          </div>
          {zoom && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setZoom(false);
              }}
              aria-label="닫기"
              style={{
                position: "absolute",
                top: 20,
                right: 24,
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: "none",
                background: "rgba(255,255,255,0.12)",
                color: "#fff",
                fontSize: 20,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </figure>
  );
}
