"use client";

/**
 * 신한투자증권 · 세 가지 시나리오 프로토타입 — 시나리오별 카드 + 캐러셀 (시안 A·B·C)
 *  - 카드 하나 = 시나리오 하나(Figma 쇼케이스 2001:11941의 한 열). 폰은 Figma 프로토타입 연결대로 자동 재생된다.
 *  - A 스토리형: 단계 진행 막대 + 꺼진 화면에 시간 타이틀, 한 시나리오가 끝나면 다음 카드로
 *  - B 플레이어형: 재생 버튼 + 챕터 막대(누르면 그 단계로), 가로 선반에 여러 장
 *  - C 스토리보드형: 큰 폰 + 단계 목록(지금 단계 강조), 위 탭으로 전환
 *  - 데이터·자막: src/data/shinhan-scenarios.ts / 시안 비교: /preview/scenario
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { COLUMNS, type Column } from "@/data/shinhan-scenarios";
import {
  ArrowButton,
  BAR_H,
  CARD_BG,
  COL_W,
  IdentityBar,
  PHONE,
  PauseIcon,
  Phone,
  PlayIcon,
  PlayOverlay,
  Reveal,
  RollingText,
  Scaled,
  useFrame,
  usePlayer,
  useStage,
  useSwipe,
  useViewportH,
  useWidth,
  type PlayerApi,
} from "./parts";
import type { ScenarioVariant } from "./variants";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** 밝은 톤(C): 카드 배경은 탭의 '선택 안 된' 배지 색, 시나리오 정보 영역은 흰색 */
// C(글에 쓰는 시안) 색. 배경은 그레이스케일 #f2f4f6(선택 안 된 탭 배지 톤). 글의 파란 이미지 배경과 맞추지 않는다(2026-12-03 사용자 지정)
const LIGHT = {
  bg: "#f2f4f6",
  panel: "#ffffff",
  text: "#191f28",
  sub: "#4e5968",
  soft: "#6b7684",
  mute: "#8b95a1",
  faint: "#b0b8c1",
  line: "#d1d6db",
  track: "#dfe3e8",
  tab: "#ffffff",
  accent: "#3182f6",
};
const RADIUS = 18;
const n = COLUMNS.length;
const wrap = (i: number) => ((i % n) + n) % n;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** 지금 보이는 카드 번호 + 카드별 '처음부터' 키(다시 올 때마다 1씩) */
function useActive() {
  const [idx, setIdx] = useState(0);
  const [keys, setKeys] = useState(() => COLUMNS.map(() => 0));
  const cur = useRef(0);
  const go = (to: number) => {
    const next = wrap(to);
    if (next === cur.current) return;
    cur.current = next;
    setIdx(next);
    setKeys((k) => k.map((v, j) => (j === next ? v + 1 : v)));
  };
  return { idx, keys, go };
}

/* ═══════════════════════ A · 스토리형 ═══════════════════════ */

const A_H = 1111;

function StoryBars({ api, count }: { api: PlayerApi; count: number }) {
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  useFrame(api, () => {
    const { step, p } = api.progress();
    fills.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${i < step ? 1 : i === step ? p : 0})`;
    });
  });
  return (
    <div style={{ position: "absolute", left: 76.5, top: 20, width: PHONE.w, display: "flex", gap: 5 }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.32)", overflow: "hidden" }}>
          <span ref={(el) => { fills.current[i] = el; }} style={{ display: "block", width: "100%", height: "100%", background: "#fff", transform: "scaleX(0)", transformOrigin: "0 50%" }} />
        </span>
      ))}
    </div>
  );
}

function StoryCard(p: { col: Column; width: number; near: boolean; play: boolean; resetKey: number; onEnd: () => void; needsStart: boolean; onStart: () => void }) {
  const { col } = p;
  const { vpRef, step, api } = usePlayer(col, { near: p.near, play: p.play, loop: false, resetKey: p.resetKey, titleCards: true, onEnd: p.onEnd });
  const s = col.steps[step];
  return (
    <Scaled w={COL_W} h={A_H} width={p.width} style={{ borderRadius: RADIUS, overflow: "hidden", background: CARD_BG }}>
      <StoryBars api={api} count={col.steps.length} />
      <div style={{ position: "absolute", left: 80.5, top: 36, width: 367, color: "#fff", wordBreak: "keep-all" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <RollingText text={s.time} style={{ fontSize: 24, lineHeight: "30px", fontWeight: 700, letterSpacing: "-0.5px", fontVariantNumeric: "tabular-nums" }} />
          <Reveal k={step} style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.3px", opacity: 0.85 }}>
            {s.label}
          </Reveal>
        </div>
        <Reveal k={step} delay={90} style={{ marginTop: 4, fontSize: 17, lineHeight: 1.4, fontWeight: 500, letterSpacing: "-0.37px" }}>
          {s.lines[0]}
          <br />
          {s.lines[1]}
        </Reveal>
      </div>
      <Phone x={76.5} y={125} vpRef={vpRef}>
        {p.needsStart && <PlayOverlay onPlay={p.onStart} />}
      </Phone>
      <IdentityBar col={col} y={A_H - BAR_H} />
    </Scaled>
  );
}

/** 가운데 카드 기준 자리: -1(왼쪽) · 0(가운데) · 1(오른쪽). 세 장이 돌아가며 항상 양옆에 보인다 */
const slot = (i: number, at: number) => wrap(i - at + 1) - 1;

function StoryCarousel() {
  const ref = useRef<HTMLElement>(null);
  const width = useWidth(ref);
  const vh = useViewportH();
  const stage = useStage(ref);
  const { idx, keys, go } = useActive();
  const [started, setStarted] = useState(false);
  const mobile = width > 0 && width < 600;
  const cardW = Math.round(mobile ? width * 0.8 : Math.min(width * 0.56, 440, ((vh - 150) * COL_W) / A_H));
  const gap = mobile ? 12 : 24;
  const canPlay = stage.visible && stage.docVisible && (!stage.reduced || started);
  const nav = (to: number) => {
    setStarted(true);
    go(to);
  };
  const swipe = useSwipe((d) => nav(idx + d));
  const edge = width / 2 - cardW / 2 - gap / 2;

  // 한쪽 끝에서 반대쪽 끝으로 넘어가는 카드는 가운데를 가로지르지 않게 잠깐 숨긴다
  const [hidden, setHidden] = useState<number | null>(null);
  const prev = useRef(idx);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useLayoutEffect(() => {
    const old = prev.current;
    if (old === idx) return;
    prev.current = idx;
    const jumped = COLUMNS.findIndex((_, i) => Math.abs(slot(i, idx) - slot(i, old)) > 1);
    clearTimeout(timer.current);
    setHidden(jumped >= 0 ? jumped : null);
    if (jumped >= 0) timer.current = setTimeout(() => setHidden(null), 650);
  }, [idx]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <figure ref={ref} style={{ margin: "32px 0" }} aria-label="세 가지 시나리오 프로토타입">
      <div {...swipe.handlers} style={{ position: "relative", overflow: "hidden", touchAction: "pan-y" }}>
        {/* 높이 자리(스크립트가 뜨기 전에도 카드 높이만큼 비워 둔다) */}
        <div aria-hidden style={{ width: width ? cardW : `min(56%, 440px, calc((100vh - 150px) * ${COL_W / A_H}))`, aspectRatio: `${COL_W} / ${A_H}`, margin: "4px auto" }} />
        {width > 0 &&
          COLUMNS.map((col, i) => {
            const o = slot(i, idx);
            const active = o === 0;
            const left = width / 2 - cardW / 2 + o * (cardW + gap);
            return (
              <div
                key={col.key}
                aria-hidden={!active}
                onClick={() => {
                  if (!active && !swipe.moved.current) nav(i);
                }}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 4,
                  width: cardW,
                  zIndex: active ? 2 : 1,
                  transform: `translate3d(${left}px, 0, 0) scale(${active ? 1 : 0.9})`,
                  opacity: hidden === i ? 0 : active ? 1 : 0.45,
                  transition: hidden === i ? `transform 0.7s ${EASE}` : `transform 0.7s ${EASE}, opacity 0.6s ease`,
                  cursor: active ? "default" : "pointer",
                }}
              >
                <StoryCard col={col} width={cardW} near={stage.near} play={canPlay && active} resetKey={keys[i]} onEnd={() => go(i + 1)} needsStart={active && stage.reduced && !started} onStart={() => setStarted(true)} />
              </div>
            );
          })}
        {!mobile && width > 0 && (
          <>
            <ArrowButton dir="left" label="이전 시나리오" onClick={() => nav(idx - 1)} style={{ position: "absolute", left: edge - 20, top: "50%", marginTop: -20 }} />
            <ArrowButton dir="right" label="다음 시나리오" onClick={() => nav(idx + 1)} style={{ position: "absolute", right: edge - 20, top: "50%", marginTop: -20 }} />
          </>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 16 }}>
        {COLUMNS.map((col, i) => (
          <button
            key={col.key}
            aria-label={`${col.title} 시나리오 보기`}
            aria-current={i === idx}
            onClick={() => nav(i)}
            style={{ width: i === idx ? 22 : 7, height: 7, borderRadius: 4, border: "none", padding: 0, background: i === idx ? "#191f28" : "#d1d6db", transition: "width 0.4s, background 0.4s", cursor: "pointer" }}
          />
        ))}
      </div>
    </figure>
  );
}

/* ═══════════════════════ B · 플레이어형 ═══════════════════════ */

const B_PLAYER_Y = 951;
const B_H = 1160;

/** 챕터 막대: 단계 길이에 비례한 구간 + 시간 라벨. 누르면 그 단계로 */
function Scrubber(p: { api: PlayerApi; col: Column; step: number; x: number; y: number; w: number; playing?: boolean; onToggle?: () => void; onJump: (i: number) => void; light?: boolean }) {
  const { api, col, step, light } = p;
  const hasButton = !!p.onToggle;
  const trackX = hasButton ? 48 : 0;
  const trackW = p.w - trackX;
  const gapX = 4;
  const usable = trackW - gapX * (api.durs.length - 1);
  const base = 40;
  const total = sum(api.durs);
  const widths = api.durs.map((d) => base + (usable - base * api.durs.length) * (d / total));
  const lefts = widths.map((_, i) => sum(widths.slice(0, i)) + gapX * i);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const knob = useRef<HTMLSpanElement>(null);
  useFrame(api, () => {
    const { step: s, p: q } = api.progress();
    fills.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${i < s ? 1 : i === s ? q : 0})`;
    });
    if (knob.current) knob.current.style.transform = `translateX(${lefts[s] + widths[s] * q}px)`;
  });
  return (
    <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: 46 }}>
      {hasButton && (
        <button
          onClick={p.onToggle}
          aria-label={p.playing ? "일시정지" : "재생"}
          style={{ position: "absolute", left: 0, top: 0, width: 36, height: 36, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 }}
        >
          {p.playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
        </button>
      )}
      <div style={{ position: "absolute", left: trackX, top: 0, width: trackW, height: 46 }}>
        {col.steps.map((st, i) => (
          <button
            key={i}
            onClick={() => p.onJump(i)}
            title={`${st.time} ${st.label}`}
            aria-label={`${st.time} ${st.label}부터 보기`}
            style={{ position: "absolute", left: lefts[i], top: 0, width: widths[i], height: 46, padding: 0, border: "none", background: "transparent", cursor: "pointer" }}
          >
            <span style={{ position: "absolute", left: 0, right: 0, top: 16, height: 4, borderRadius: 2, background: light ? LIGHT.track : "rgba(255,255,255,0.3)", overflow: "hidden" }}>
              <span ref={(el) => { fills.current[i] = el; }} style={{ display: "block", width: "100%", height: "100%", background: light ? LIGHT.accent : "#fff", transform: "scaleX(0)", transformOrigin: "0 50%" }} />
            </span>
            <span
              style={{
                position: "absolute",
                left: 0,
                top: 27,
                fontSize: 12.5,
                lineHeight: "16px",
                fontWeight: i === step ? 700 : 500,
                color: light ? (i === step ? LIGHT.text : LIGHT.mute) : i === step ? "#fff" : "rgba(255,255,255,0.55)",
                whiteSpace: "nowrap",
                fontVariantNumeric: "tabular-nums",
                letterSpacing: "-0.2px",
                transition: "color 0.3s",
              }}
            >
              {st.time}
            </span>
          </button>
        ))}
        <span
          ref={knob}
          style={{ position: "absolute", left: -6, top: 12, width: 12, height: 12, borderRadius: "50%", background: light ? LIGHT.accent : "#fff", boxShadow: light ? "0 0 0 2px #fff, 0 1px 4px rgba(0,0,0,0.18)" : "0 1px 4px rgba(0,0,0,0.3)", pointerEvents: "none" }}
        />
      </div>
    </div>
  );
}

function PlayerCard(p: { col: Column; width: number; near: boolean; play: boolean; onToggle: () => void; onJumpStart: () => void; needsStart: boolean; onStart: () => void }) {
  const { col } = p;
  const { vpRef, step, api } = usePlayer(col, { near: p.near, play: p.play, loop: true, resetKey: 0 });
  const s = col.steps[step];
  return (
    <Scaled w={COL_W} h={B_H} width={p.width} style={{ borderRadius: RADIUS, overflow: "hidden", background: CARD_BG }}>
      <Reveal k={step} style={{ position: "absolute", left: 80.5, top: 28, width: 365, wordBreak: "keep-all" }}>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.4, letterSpacing: "-0.308px", color: "rgba(255,255,255,0.5)" }}>
          {s.time}
          <span style={{ color: "#fff" }}> {s.label}</span>
        </p>
        <p style={{ margin: "5px 0 0", fontSize: 18, lineHeight: 1.4, letterSpacing: "-0.396px", color: "#fff", fontWeight: 500 }}>
          {s.lines[0]}
          <br />
          {s.lines[1]}
        </p>
      </Reveal>
      <Phone x={76.5} y={125} vpRef={vpRef}>
        {p.needsStart && <PlayOverlay onPlay={p.onStart} />}
      </Phone>
      <Scrubber
        api={api}
        col={col}
        step={step}
        x={76.5}
        y={B_PLAYER_Y}
        w={PHONE.w}
        playing={p.play}
        onToggle={p.onToggle}
        onJump={(i) => {
          p.onJumpStart();
          api.jumpTo(i);
        }}
      />
      <IdentityBar col={col} y={B_H - BAR_H} />
    </Scaled>
  );
}

function PlayerShelf() {
  const ref = useRef<HTMLElement>(null);
  const sc = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const vh = useViewportH();
  const stage = useStage(ref);
  const [inView, setInView] = useState(() => COLUMNS.map(() => false));
  const [paused, setPaused] = useState(() => COLUMNS.map(() => false));
  const [started, setStarted] = useState(false);
  const mobile = width > 0 && width < 600;
  const gap = 16;
  const cardW = width > 0 ? Math.round(mobile ? width * 0.82 : Math.min((width - gap - 56) / 2, ((vh - 150) * COL_W) / B_H)) : 0;
  // 스크립트가 뜨기 전에도 카드 높이만큼 자리를 잡아 둔다
  const cardCss = cardW || `min(calc((100% - ${gap + 56}px) / 2), calc((100vh - 150px) * ${COL_W / B_H}))`;
  const canPlay = stage.visible && stage.docVisible && (!stage.reduced || started);

  // 선반 안에서 60% 이상 보이는 카드만 재생
  useEffect(() => {
    const root = sc.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) =>
        setInView((prev) => {
          const next = prev.slice();
          for (const e of entries) next[Number((e.target as HTMLElement).dataset.i)] = e.intersectionRatio >= 0.6;
          return next;
        }),
      { root, threshold: [0, 0.6, 1] },
    );
    root.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const setPause = (i: number, v: boolean) => setPaused((prev) => prev.map((x, j) => (j === i ? v : x)));
  const scrollTo = (i: number) => sc.current?.scrollTo({ left: i * (cardW + gap), behavior: "smooth" });
  const scrollBy = (d: number) => sc.current?.scrollBy({ left: d * (cardW + gap), behavior: "smooth" });

  return (
    <figure ref={ref} style={{ margin: "32px 0" }} aria-label="세 가지 시나리오 프로토타입">
      <style>{`.scn-shelf::-webkit-scrollbar{display:none}`}</style>
      <div ref={sc} className="scn-shelf" style={{ display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", overscrollBehaviorX: "contain" }}>
        {COLUMNS.map((col, i) => {
          const play = canPlay && inView[i] && !paused[i];
          return (
            <div key={col.key} data-i={i} style={{ flex: "none", width: cardCss, scrollSnapAlign: "start" }}>
              <PlayerCard
                col={col}
                width={cardW}
                near={stage.near}
                play={play}
                onToggle={() => {
                  if (play) setPause(i, true);
                  else {
                    setStarted(true);
                    setPause(i, false);
                  }
                }}
                onJumpStart={() => {
                  setStarted(true);
                  setPause(i, false);
                }}
                needsStart={stage.reduced && !started}
                onStart={() => setStarted(true)}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 14 }}>
        {COLUMNS.map((col, i) => (
          <button
            key={col.key}
            onClick={() => scrollTo(i)}
            style={{ height: 32, padding: "0 12px", borderRadius: 999, border: "none", background: inView[i] ? "#191f28" : "#f2f4f6", color: inView[i] ? "#fff" : "#4e5968", fontSize: 13, fontWeight: 600, letterSpacing: "-0.2px", cursor: "pointer", whiteSpace: "nowrap", transition: "background 0.3s, color 0.3s" }}
          >
            {col.badge.slice(0, 1)} {col.title}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        {!mobile && (
          <>
            <ArrowButton dir="left" label="이전 카드" onClick={() => scrollBy(-1)} style={{ width: 34, height: 34, boxShadow: "none", border: "1px solid #e5e8eb" }} />
            <ArrowButton dir="right" label="다음 카드" onClick={() => scrollBy(1)} style={{ width: 34, height: 34, boxShadow: "none", border: "1px solid #e5e8eb" }} />
          </>
        )}
      </div>
    </figure>
  );
}

/* ═══════════════════════ C · 스토리보드형 ═══════════════════════ */

// 글의 다른 이미지 블록처럼 본문 폭을 다 쓰는 배경 한 장에 탭·폰·정보를 넣는다(2026-12-03 사용자 지정: 가로·배경 통일).
// 넓은 화면: 폰 | (시나리오 정보 + 단계 목록)을 가운데 둔다. 본문 808px이면 0.536배로, 이전에 0.65배로 줄였던 크기와 같다
const C_W = 1508;
const C_TOP = 36;
const C_GAP = 52;
const C_ID_W = Math.round(465 * 1.3); // 시나리오 정보 흰 카드는 1.3배(2026-12-03 사용자 지정)
const C_ID_S = C_ID_W / COL_W;
const C_GROUP_W = PHONE.w + C_GAP + C_ID_W;
const C_X = (C_W - C_GROUP_W) / 2;
const C_PANEL_X = C_X + PHONE.w + C_GAP;
const C_H = C_TOP + PHONE.h + 44;
// 좁은 화면: 시나리오 정보 · 폰 · 챕터 막대 · 자막을 위에서 아래로
const CN_INSET = 24;
const CN_BAR_S = (COL_W - CN_INSET * 2) / COL_W;
const CN_PHONE_Y = CN_INSET + BAR_H * CN_BAR_S + 28;
const CN_SCRUB_Y = CN_PHONE_Y + PHONE.h + 22;
const CN_CAP_Y = CN_SCRUB_Y + 46 + 10;
const CN_H = CN_CAP_Y + 82;

/** 단계 목록: 지금 단계만 펼치고, 단계 사이 선이 진행만큼 차오른다. 누르면 그 단계로 */
function Timeline({ api, col, step, onJump, style }: { api: PlayerApi; col: Column; step: number; onJump: (i: number) => void; style: React.CSSProperties }) {
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  useFrame(api, () => {
    const { step: s, p } = api.progress();
    fills.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleY(${i < s ? 1 : i === s ? p : 0})`;
    });
  });
  return (
    <div style={style}>
      {col.steps.map((st, i) => {
        const cur = i === step;
        const done = i < step;
        const last = i === col.steps.length - 1;
        const tone = cur ? LIGHT.text : done ? LIGHT.soft : LIGHT.faint;
        return (
          <button
            key={i}
            onClick={() => onJump(i)}
            aria-label={`${st.time} ${st.label}부터 보기`}
            aria-current={cur ? "step" : undefined}
            style={{ position: "relative", display: "block", width: "100%", textAlign: "left", padding: `0 0 ${last ? 0 : 34}px 44px`, border: "none", background: "none", color: tone, cursor: "pointer", font: "inherit", transition: "color 0.4s" }}
          >
            {!last && (
              <span style={{ position: "absolute", left: 10, top: 28, bottom: -8, width: 2, borderRadius: 1, background: LIGHT.line, overflow: "hidden" }}>
                <span ref={(el) => { fills.current[i] = el; }} style={{ display: "block", width: "100%", height: "100%", background: LIGHT.accent, transform: "scaleY(0)", transformOrigin: "50% 0" }} />
              </span>
            )}
            <span
              style={{
                position: "absolute",
                left: 3,
                top: 10,
                width: 16,
                height: 16,
                boxSizing: "border-box",
                borderRadius: "50%",
                border: `2px solid ${i <= step ? LIGHT.accent : LIGHT.line}`,
                background: i <= step ? LIGHT.accent : LIGHT.panel,
                boxShadow: cur ? "0 0 0 6px rgba(49,130,246,0.18)" : "0 0 0 0 rgba(49,130,246,0)",
                transition: "box-shadow 0.4s, background 0.4s, border-color 0.4s",
              }}
            />
            <span style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <span style={{ fontSize: 26, lineHeight: "36px", fontWeight: 700, letterSpacing: "-0.6px", fontVariantNumeric: "tabular-nums" }}>{st.time}</span>
              <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: "-0.4px" }}>{st.label}</span>
            </span>
            <span style={{ display: "grid", gridTemplateRows: cur ? "1fr" : "0fr", transition: `grid-template-rows 0.55s ${EASE}` }}>
              <span style={{ overflow: "hidden" }}>
                <span style={{ display: "block", paddingTop: 6, fontSize: 20, lineHeight: 1.45, fontWeight: 500, letterSpacing: "-0.45px", color: LIGHT.sub, wordBreak: "keep-all" }}>
                  {st.lines[0]}
                  <br />
                  {st.lines[1]}
                </span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function BoardCard(p: { col: Column; width: number; wide: boolean; near: boolean; play: boolean; resetKey: number; onEnd: () => void; onApi: (a: PlayerApi) => void; onJumpStart: () => void; needsStart: boolean; onStart: () => void }) {
  const { col, wide } = p;
  const { vpRef, step, api } = usePlayer(col, { near: p.near, play: p.play, loop: false, resetKey: p.resetKey, onEnd: p.onEnd });
  const onApi = p.onApi;
  useLayoutEffect(() => onApi(api), [api, onApi]);
  const jump = (i: number) => {
    p.onJumpStart();
    api.jumpTo(i);
  };
  const s = col.steps[step];
  // 넓을 때와 좁을 때 같은 요소 순서를 유지한다(폰이 다시 만들어지지 않게)
  return (
    <Scaled w={wide ? C_W : COL_W} h={wide ? C_H : CN_H} width={p.width}>
      <Phone x={wide ? C_X : 76.5} y={wide ? C_TOP : CN_PHONE_Y} vpRef={vpRef}>
        {p.needsStart && <PlayOverlay onPlay={p.onStart} />}
      </Phone>
      {/* 시나리오 정보(Figma 쇼케이스 하단 바)를 흰 카드로 띄운다 */}
      <div style={{ position: "absolute", left: wide ? C_PANEL_X : CN_INSET, top: wide ? C_TOP : CN_INSET, width: COL_W, height: BAR_H, transform: `scale(${wide ? C_ID_S : CN_BAR_S})`, transformOrigin: "0 0" }}>
        <IdentityBar col={col} y={0} radius={18} bg={LIGHT.panel} />
      </div>
      {wide ? (
        <Timeline api={api} col={col} step={step} onJump={jump} style={{ position: "absolute", left: C_PANEL_X, top: C_TOP + BAR_H * C_ID_S + 44, width: C_ID_W }} />
      ) : (
        <>
          <Scrubber api={api} col={col} step={step} x={76.5} y={CN_SCRUB_Y} w={PHONE.w} onJump={jump} light />
          <Reveal k={step} style={{ position: "absolute", left: 80.5, top: CN_CAP_Y, width: 367, wordBreak: "keep-all" }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: "-0.3px", color: LIGHT.text }}>{s.label}</p>
            <p style={{ margin: "4px 0 0", fontSize: 17, lineHeight: 1.4, fontWeight: 500, letterSpacing: "-0.37px", color: LIGHT.sub }}>
              {s.lines[0]}
              <br />
              {s.lines[1]}
            </p>
          </Reveal>
        </>
      )}
    </Scaled>
  );
}

function Tabs({ idx, apis, onPick, compact }: { idx: number; apis: React.RefObject<(PlayerApi | null)[]>; onPick: (i: number) => void; compact: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  useEffect(() => {
    const api = apis.current[idx];
    if (!api) return;
    const total = sum(api.durs);
    return api.onFrame(() => {
      const { step, p } = api.progress();
      const done = sum(api.durs.slice(0, step)) + p * api.durs[step];
      bars.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${i === idx ? done / total : 0})`;
      });
    });
  }, [idx, apis]);
  return (
    <div role="tablist" aria-label="시나리오" style={{ display: "flex", gap: compact ? 6 : 8 }}>
      {COLUMNS.map((col, i) => (
        <button
          key={col.key}
          role="tab"
          aria-selected={i === idx}
          onClick={() => onPick(i)}
          style={{
            position: "relative",
            overflow: "hidden",
            flex: 1,
            minWidth: 0,
            height: compact ? 36 : 44,
            borderRadius: compact ? 10 : 12,
            border: "none",
            cursor: "pointer",
            background: i === idx ? LIGHT.text : LIGHT.tab,
            color: i === idx ? "#fff" : LIGHT.sub,
            fontSize: compact ? 13 : 14,
            fontWeight: 700,
            letterSpacing: "-0.3px",
            padding: "0 8px",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            transition: "background 0.3s, color 0.3s",
          }}
        >
          {col.badge.slice(0, 1)} {col.title}
          <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: i === idx ? "rgba(255,255,255,0.16)" : "transparent" }}>
            <span ref={(el) => { bars.current[i] = el; }} style={{ display: "block", width: "100%", height: "100%", background: "#3182f6", transform: "scaleX(0)", transformOrigin: "0 50%" }} />
          </span>
        </button>
      ))}
    </div>
  );
}

function BoardTabs() {
  const ref = useRef<HTMLElement>(null);
  const colW = useWidth(ref);
  const stage = useStage(ref);
  const { idx, keys, go } = useActive();
  const [started, setStarted] = useState(false);
  const apis = useRef<(PlayerApi | null)[]>(COLUMNS.map(() => null));
  const [onApis] = useState(() => COLUMNS.map((_, i) => (a: PlayerApi) => { apis.current[i] = a; }));
  const wide = colW === 0 || colW >= 640;
  // 설계 좌표 → 화면 배율. 탭 줄의 폭·여백도 같은 배율로 잡아 폰·정보 카드와 줄을 맞춘다
  const s = colW / (wide ? C_W : COL_W);
  const padTop = Math.round((wide ? 44 : CN_INSET) * s);
  const padX = Math.round(CN_INSET * s);
  const canPlay = stage.visible && stage.docVisible && (!stage.reduced || started);
  const nav = (to: number) => {
    setStarted(true);
    go(to);
  };
  const swipe = useSwipe((d) => nav(idx + d));

  return (
    <figure ref={ref} style={{ margin: "32px 0" }} aria-label="세 가지 시나리오 프로토타입">
      {/* 글의 이미지 블록처럼 본문 폭을 다 쓰는 배경 한 장. 모서리도 이미지와 같은 비율(808px에서 20px) */}
      <div style={{ background: LIGHT.bg, borderRadius: colW ? Math.round(colW * 0.025) : 20, overflow: "hidden" }}>
        {/* 폭을 재기 전(서버 렌더)에도 같은 비율로 자리를 잡아 둔다 */}
        <div style={wide ? { width: colW ? C_GROUP_W * s : `${(C_GROUP_W / C_W) * 100}%`, margin: "0 auto", paddingTop: padTop || 24 } : { padding: `${padX}px ${padX}px 0` }}>
          <Tabs idx={idx} apis={apis} onPick={nav} compact={wide} />
        </div>
        <div {...swipe.handlers} style={{ overflow: "hidden", touchAction: "pan-y" }}>
          <div style={{ display: "flex", transform: `translate3d(${-idx * colW}px, 0, 0)`, transition: `transform 0.7s ${EASE}` }}>
            {COLUMNS.map((col, i) => (
              <div key={col.key} aria-hidden={i !== idx} style={{ flex: "none", width: colW || "100%" }}>
                <BoardCard
                  col={col}
                  width={colW}
                  wide={wide}
                  near={stage.near}
                  play={canPlay && i === idx}
                  resetKey={keys[i]}
                  onEnd={() => go(i + 1)}
                  onApi={onApis[i]}
                  onJumpStart={() => setStarted(true)}
                  needsStart={i === idx && stage.reduced && !started}
                  onStart={() => setStarted(true)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═══════════════════════ 내보내기 ═══════════════════════ */

/** 글에 쓰는 시안(C 스토리보드형, 2026-12-03 결정) */
export { BoardTabs as ScenarioBoard };

/** 시안 비교용(/preview/scenario) */
export default function ScenarioCarousel({ variant = "a" }: { variant?: ScenarioVariant }) {
  if (variant === "b") return <PlayerShelf />;
  if (variant === "c") return <BoardTabs />;
  return <StoryCarousel />;
}
