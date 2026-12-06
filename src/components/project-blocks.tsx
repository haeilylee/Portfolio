import React from "react";
import type { Block } from "@/lib/projects";
import CodeBlock from "@/components/code-block";
import ImageZoom from "@/components/image-zoom";
import EmbedBlock from "@/components/embed-block";

/**
 * 프로젝트 상세 본문 블록 렌더러.
 * /projects/[slug] 상세 본문 블록 렌더링.
 */

export function renderWithHighlights(text: string, highlights: string[] = []) {
  if (!highlights.length) return <>&ldquo;{text}&rdquo;</>;
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;
  for (const phrase of highlights) {
    const idx = remaining.indexOf(phrase);
    if (idx === -1) continue;
    if (idx > 0) parts.push(remaining.slice(0, idx));
    parts.push(
      <span key={key++} style={{ background: "linear-gradient(transparent 55%, rgba(49, 130, 246, 0.23) 55%)", padding: "0 1px", fontWeight: 700, color: "#111" }}>
        {phrase}
      </span>
    );
    remaining = remaining.slice(idx + phrase.length);
  }
  if (remaining) parts.push(remaining);
  return <>&ldquo;{parts}&rdquo;</>;
}

function parseInlineCode(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|>([^<]+)</g;
  let last = 0;
  let m;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      parts.push(<strong key={key++} style={{ fontWeight: 700, color: "inherit" }}>{m[1]}</strong>);
    } else {
      parts.push(
        <code
          key={key++}
          style={{
            fontFamily: "'Geist Mono', 'SF Mono', 'Fira Code', monospace",
            fontSize: "0.85em",
            background: "#f2f2f2",
            border: "1px solid #e4e4e4",
            borderRadius: "5px",
            padding: "1px 6px",
            color: "#333",
            letterSpacing: "0",
          }}
        >
          {m[2]}
        </code>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function renderInlineText(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {parseInlineCode(line)}
    </React.Fragment>
  ));
}

const stepTagColors: Record<string, { bg: string; fg: string }> = {
  green: { bg: "#e7f6ec", fg: "#1f8a4c" },
  purple: { bg: "#efeafd", fg: "#6d3fd6" },
  blue: { bg: "#e8f1ff", fg: "#1a5fd0" },
  orange: { bg: "#fff2e5", fg: "#FF7B00" },
  gray: { bg: "#f0f0f0", fg: "#666" },
};

// 리스트 번호 배지·카드 배경 (빨강: #f04452 5%, 주황: 번호만 #FF7B00)
function listTone(tone?: string) {
  if (tone === "red") return { badge: "#f04452", bg: "rgba(240, 68, 82, 0.05)" };
  if (tone === "orange") return { badge: "#FF7B00", bg: "#f5f6f8" }; // 주황은 번호만, 카드는 기본 회색
  return { badge: "#2c5cff", bg: "#f5f6f8" };
}

export function renderBlock(block: Block, idx: number) {
  if (block.type === "step") {
    const colors = stepTagColors[block.tagColor ?? "gray"] ?? stepTagColors.gray;
    return (
      <div key={idx} style={{ margin: "0 0 28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
          <span style={{ fontSize: "16px", fontWeight: 700, color: "#111", letterSpacing: "-0.03em" }}>
            {block.step?.replace(/^\s*step\s*/i, "").trim() ? `Step ${block.step.replace(/^\s*step\s*/i, "").trim()} · ` : ""}{block.title}
          </span>
          {block.tag && (
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.02em",
                padding: "3px 10px",
                borderRadius: "20px",
                background: colors.bg,
                color: colors.fg,
              }}
            >
              {block.tag}
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: "17px",
            color: "#555",
            lineHeight: 1.8,
            letterSpacing: "-0.02em",
            margin: 0,
            wordBreak: "keep-all",
          }}
        >
          {renderInlineText(block.content)}
        </p>
      </div>
    );
  }
  if (block.type === "text") {
    return (
      <p
        key={idx}
        style={{
          fontSize: "17px",
          color: "#555",
          lineHeight: 1.8,
          letterSpacing: "-0.02em",
          margin: "0 0 28px",
          wordBreak: "keep-all",
        }}
      >
        {renderInlineText(block.content)}
      </p>
    );
  }
  if (block.type === "image") {
    return (
      <figure key={idx} data-media={block.src} style={{ margin: "32px 0" }}>
        <ImageZoom src={block.src} alt={block.alt ?? ""} />
        {block.caption && (
          <figcaption style={{ fontSize: "12px", color: "#bbb", textAlign: "center", marginTop: "8px", letterSpacing: "-0.02em" }}>
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }
  if (block.type === "code") {
    return (
      <div key={idx} style={{ margin: "32px 0" }}>
        <CodeBlock
          code={block.code}
          lang={block.lang ?? "tsx"}
          filename={block.filename}
        />
      </div>
    );
  }
  if (block.type === "table") {
    return (
      <div
        key={idx}
        style={{
          margin: "28px 0",
          border: "1px solid #ececf0",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {block.rows.map((row, i) => (
          <div
            key={i}
            style={{
              display: "grid",
              gridTemplateColumns: "120px 1fr",
              gap: "16px",
              padding: "14px 20px",
              borderTop: i === 0 ? "none" : "1px solid #ececf0",
              fontSize: "15px",
              lineHeight: 1.65,
            }}
          >
            <span style={{ fontFamily: "'SF Mono', 'Fira Code', monospace", fontWeight: 700, color: block.tone === "orange" ? "#FF7B00" : "#1a3fd0", fontSize: "14px" }}>
              {row.term}
            </span>
            <span style={{ color: "#474c55", wordBreak: "keep-all" }}>{row.desc}</span>
          </div>
        ))}
      </div>
    );
  }
  if (block.type === "list" && block.layout === "stacked") {
    // 제목 아래 내용: 항목마다 회색 카드(기존 리스트와 같은 배경) + 번호 배지 + 굵은 제목 줄 + 그 아래 설명
    const lt = listTone(block.tone);
    return (
      <ol key={idx} style={{ listStyle: "none", padding: 0, margin: "28px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
        {block.items.map((item, i) => (
          <li key={i} style={{ display: "flex", gap: "16px", alignItems: "flex-start", wordBreak: "keep-all", padding: "20px 22px", borderRadius: "14px", background: lt.bg }}>
            <span style={{
              width: "26px",
              height: "26px",
              borderRadius: "8px",
              background: lt.badge,
              color: "#fff",
              fontSize: "13px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              marginTop: "1px",
            }}>
              {i + 1}
            </span>
            <div style={{ minWidth: 0 }}>
              {item.title && (
                <div style={{ fontSize: "17px", fontWeight: 700, color: "#111", letterSpacing: "-0.03em", lineHeight: 1.6, marginBottom: "6px" }}>{item.title}</div>
              )}
              <div style={{ fontSize: "16px", lineHeight: 1.75, letterSpacing: "-0.02em", color: "#474c55" }}>{renderInlineText(item.content)}</div>
            </div>
          </li>
        ))}
      </ol>
    );
  }
  if (block.type === "list") {
    return (
      <ol key={idx} style={{ listStyle: "none", padding: 0, margin: "28px 0", display: "flex", flexDirection: "column", gap: "10px" }}>
        {block.items.map((item, i) => (
          <li
            key={i}
            style={{
              position: "relative",
              padding: "14px 16px 14px 50px",
              background: listTone(block.tone).bg,
              borderRadius: "12px",
              fontSize: "16px",
              lineHeight: 1.75,
              letterSpacing: "-0.02em",
              color: "#474c55",
              wordBreak: "keep-all",
            }}
          >
            <span style={{
              position: "absolute",
              left: "14px",
              top: "14px",
              width: "22px",
              height: "22px",
              borderRadius: "7px",
              background: listTone(block.tone).badge, // tone: 리스트 넘버링 색 옵션 (기본 파랑 · 빨강 · 주황)
              color: "#fff",
              fontSize: "11px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}>
              {i + 1}
            </span>
            {item.title && <strong style={{ color: "#111", fontWeight: 700 }}>{item.title}</strong>}{item.title ? " " : ""}{item.content}
          </li>
        ))}
      </ol>
    );
  }
  if (block.type === "callout") {
    const t = block.tone === "orange"
      ? { bg: "#fff2e5", label: "#FF7B00", dot: "#FF7B00" }
      : { bg: "#f0f4ff", label: "#1a3fd0", dot: "#2c5cff" };
    return (
      <div
        key={idx}
        style={{
          background: t.bg,
          borderRadius: "12px",
          padding: "20px 24px",
          margin: "28px 0",
        }}
      >
        {block.label && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              fontSize: "12px",
              fontWeight: 700,
              color: t.label,
              letterSpacing: "0.02em",
              marginBottom: "6px",
            }}
          >
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: t.dot, flexShrink: 0, display: "inline-block" }} />
            {block.label}
          </div>
        )}
        <p
          style={{
            fontSize: "16px",
            color: "#474c55",
            lineHeight: 1.8,
            letterSpacing: "-0.02em",
            margin: 0,
            wordBreak: "keep-all",

          }}
        >
          {renderInlineText(block.content)}
        </p>
      </div>
    );
  }
  if (block.type === "spacer") {
    return <div key={idx} style={{ height: `${block.height ?? 20}px` }} />;
  }
  if (block.type === "divider") {
    return <hr key={idx} style={{ border: "none", borderTop: "1px solid #ebebeb", margin: "32px 0" }} />;
  }
  if (block.type === "embed") {
    return <EmbedBlock key={idx} name={block.name} />;
  }
  return null;
}
