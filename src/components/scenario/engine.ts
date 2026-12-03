/**
 * 신한투자증권 시나리오 프로토타입 — 폰 한 대의 재생 엔진(React와 무관한 DOM 재생기)
 *  - Clock: 화면에 보일 때만 흐르는 시계. 기다리기와 진행 중인 애니메이션을 함께 멈추고 이어 간다.
 *  - PhoneRunner: 데이터(src/data/shinhan-scenarios.ts)의 액팅을 Figma 프로토타입처럼 재생한다.
 */
import { COLUMNS, SCREENS, SCENARIO_IMG_BASE, type Act, type Column, type Step } from "@/data/shinhan-scenarios";

export const VIEW_W = 360; // Figma 프레임 가로
export const VIEW_H = 780; // 기기 화면 세로
export const EASE_OUT = "cubic-bezier(0, 0, 0.58, 1)";
export const SLOW = "cubic-bezier(0.16, 1, 0.3, 1)"; // Figma SLOW(스프링) 근사
const SCROLL_EASE = "cubic-bezier(0.45, 0.05, 0.25, 1)";

// 단계 사이 화면 전환(ms)
const CUT_OUT = 320; // 화면이 꺼지는 시간
const CUT_HOLD = 160; // 꺼진 채로 있는 시간
const CUT_IN = 420; // 다시 켜지는 시간
const TITLE_IN = 420; // 타이틀이 떠오르는 시간
const TITLE_HOLD = 1100; // 타이틀을 보여 주는 시간
const TITLE_OUT = 260; // 타이틀이 사라지는 시간
const TAP_LEAD = 360; // 탭 표시 후 다음 동작까지

export const src = (name: string) => `${SCENARIO_IMG_BASE}/${name}.webp`;

/** 모든 시나리오 화면 이미지 주소(미리 받기용) */
export function allImages(cols: Column[] = COLUMNS) {
  const ids = new Set<string>();
  for (const col of cols) {
    for (const s of col.steps) {
      if (s.start) ids.add(s.start);
      for (const a of s.acts) if (a[0] === "go" || a[0] === "overlay" || a[0] === "sheet" || a[0] === "swap") ids.add(a[1]);
    }
  }
  return Array.from(ids).map(src);
}

/** i단계로 바로 들어갈 때의 화면: 그 단계의 시작 화면, 없으면 앞 단계가 마지막으로 이동한 화면 */
export function entryScreen(steps: Step[], i: number): string | undefined {
  if (steps[i].start) return steps[i].start;
  for (let k = i - 1; k >= 0; k--) {
    const acts = steps[k].acts;
    for (let j = acts.length - 1; j >= 0; j--) {
      const a = acts[j];
      if (a[0] === "go" || a[0] === "sheet") return a[1];
    }
    if (steps[k].start) return steps[k].start;
  }
  return undefined;
}

function actMs(a: Act): number {
  switch (a[0]) {
    case "wait":
      return a[1];
    case "tap":
      return TAP_LEAD;
    case "go":
      return a[2] === "instant" ? 0 : (a[3] ?? 300);
    case "scroll":
      return a[2] ?? 1200;
    case "overlay":
      return a[3] ?? 300;
    case "close":
      return a[1] ?? 300;
    case "swap":
      return 220;
    case "sheet":
      return a[3];
    case "sleep":
      return a[1] ?? 800;
  }
}

/** 단계마다 걸리는 시간(ms) 추정 — 진행 막대용. 이 단계 자막이 바뀐 때부터 다음 단계 자막이 바뀔 때까지 */
export function stepDurations(col: Column, titleCards: boolean): number[] {
  const steps = col.steps;
  return steps.map((s, i) => {
    let ms = 0;
    if (s.start) ms += titleCards ? TITLE_IN + TITLE_HOLD + TITLE_OUT + CUT_IN : CUT_HOLD + CUT_IN;
    for (const a of s.acts) ms += actMs(a);
    const next = steps[i + 1];
    const last = s.acts[s.acts.length - 1];
    if (next?.start && last?.[0] !== "sleep") ms += CUT_OUT;
    return ms;
  });
}

/* ───────────────────────── 재생 시계 ───────────────────────── */
export class Clock {
  playing = false;
  dead = false;
  roots: HTMLElement[] = [];
  /** 재생된 시간(ms). 멈춘 동안은 흐르지 않는다 */
  t = 0;
  private last = 0;
  private raf = 0;
  private waiters: { at: number; res: () => void }[] = [];
  private listeners = new Set<() => void>();

  onTick(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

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
    const dt = this.last ? Math.min(now - this.last, 250) : 0; // 프레임이 끊겨도 한 번에 크게 건너뛰지 않게
    this.last = now;
    this.t += dt;
    if (this.waiters.some((w) => w.at <= this.t)) {
      const due = this.waiters.filter((w) => w.at <= this.t);
      this.waiters = this.waiters.filter((w) => w.at > this.t);
      due.forEach((w) => w.res());
    }
    this.listeners.forEach((fn) => fn());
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
    this.listeners.clear();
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

export type RunnerHooks = {
  /** 단계가 바뀔 때(자막을 바꿀 때) */
  onStep: (i: number) => void;
  /** loop가 아닐 때 마지막 단계를 마치면 */
  onEnd?: () => void;
  /** 단계 사이 꺼진 화면에 띄울 타이틀. 주면 타이틀을 보여 주는 만큼 전환이 길어진다 */
  titleCard?: (step: Step, i: number) => HTMLElement | null;
};

export class PhoneRunner {
  dead = false;
  private layers: Layer[] = [];
  private overlay: Overlay | null = null;
  private dark = false;
  private screens: HTMLDivElement;
  private overlays: HTMLDivElement;
  private taps: HTMLDivElement;
  private black: HTMLDivElement;
  private title: HTMLDivElement;

  constructor(
    private root: HTMLDivElement,
    private clock: Clock,
    private col: Column,
    private hooks: RunnerHooks,
  ) {
    root.replaceChildren();
    this.screens = div({ position: "absolute", inset: "0" });
    this.overlays = div({ position: "absolute", inset: "0", pointerEvents: "none" });
    this.taps = div({ position: "absolute", inset: "0", pointerEvents: "none" });
    this.black = div({ position: "absolute", inset: "0", background: "#000", opacity: "0", pointerEvents: "none" });
    this.title = div({ position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center", opacity: "0", pointerEvents: "none" });
    root.append(this.screens, this.overlays, this.taps, this.black, this.title);
  }

  /** 재생 전 화면: from 단계로 들어갈 때의 화면. dark면 꺼진 화면에서 시작한다 */
  prime(from = 0, dark = false) {
    const id = entryScreen(this.col.steps, from);
    if (id) this.replaceWith(this.makeLayer(id, 0));
    if (dark) {
      this.black.style.opacity = "1";
      this.dark = true;
    }
  }

  destroy() {
    this.dead = true;
    for (const a of this.root.getAnimations({ subtree: true })) a.cancel();
    this.root.replaceChildren();
  }

  /** 건너뛰기 직전: 지금 화면을 그대로 멈추고 어둡게 덮는다. 이 재생기는 더 쓰지 않는다 */
  async blackout(ms: number) {
    this.dead = true;
    for (const a of this.root.getAnimations({ subtree: true })) a.pause();
    const cover = div({ position: "absolute", inset: "0", background: "#000" });
    this.root.append(cover);
    await cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-in" }).finished.catch(() => undefined);
  }

  /** from 단계부터 재생. cutFirst면 첫 단계도 화면 전환(타이틀)부터 */
  async run(from = 0, opts: { loop?: boolean; cutFirst?: boolean } = {}) {
    const { loop = true, cutFirst = false } = opts;
    const steps = this.col.steps;
    let i = from;
    let first = true;
    try {
      for (;;) {
        const s = steps[i];
        const startId = first ? entryScreen(steps, i) : s.start;
        if (startId && (!first || cutFirst)) await this.cut(startId, s, i);
        else this.hooks.onStep(i);
        first = false;
        for (const act of s.acts) await this.exec(act);
        i += 1;
        if (i >= steps.length) {
          if (!loop) {
            this.check();
            this.hooks.onEnd?.();
            return;
          }
          i = 0;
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

  private async fade(el: HTMLElement, to: number, ms: number, easing = "ease-in-out") {
    const from = Number(el.style.opacity || 0);
    el.style.opacity = String(to);
    await this.play(el, [{ opacity: from }, { opacity: to }], { duration: ms, easing });
  }

  /** 단계 전환(시간 경과): 화면이 꺼졌다가 새 화면으로 켜진다. 타이틀이 있으면 꺼진 화면에 잠깐 띄운다 */
  private async cut(id: string, step: Step, i: number) {
    if (!this.dark) await this.fade(this.black, 1, CUT_OUT);
    this.clearOverlay();
    const layer = this.makeLayer(id, 0);
    this.replaceWith(layer);
    const card = this.hooks.titleCard?.(step, i) ?? null;
    if (card) {
      this.title.replaceChildren(card);
      this.hooks.onStep(i);
      this.title.style.opacity = "1";
      await this.play(this.title, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: TITLE_IN, easing: SLOW });
      await ready(layer.el);
      this.check();
      await this.wait(TITLE_HOLD);
      await this.fade(this.title, 0, TITLE_OUT, "ease-in");
      this.title.replaceChildren();
    } else {
      await ready(layer.el);
      this.check();
      this.hooks.onStep(i);
      await this.wait(CUT_HOLD);
    }
    await this.fade(this.black, 0, CUT_IN);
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
        await this.fade(this.black, 1, act[1] ?? 800);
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
    await this.wait(TAP_LEAD); // 누르는 순간에 다음 동작
  }

  private async go(id: string, tr: "dissolve" | "instant", ms: number) {
    if (this.overlay) this.clearOverlay();
    const next = this.makeLayer(id, 0);
    // 이미지가 준비된 뒤에 바꾼다(준비 전에 바꾸면 흰 화면이 잠깐 보인다)
    next.el.style.opacity = "0";
    this.screens.append(next.el);
    this.layers.push(next);
    await ready(next.el);
    this.check();
    next.el.style.opacity = "1";
    if (tr === "instant") {
      this.replaceWith(next);
      return;
    }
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
