"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Vercel Analytics + 내 방문 제외(2026-12-07 사용자 요청).
 *  · 아무 페이지 주소 끝에 ?notrack=1 을 붙여 한 번 열면, 그 브라우저의 방문은 이후 집계하지 않는다(localStorage "va-disable").
 *    다시 집계하려면 ?notrack=0. 브라우저·기기마다(휴대폰, 시크릿 창 포함) 따로 한 번씩 해야 한다.
 *  · /admin, /preview 방문은 항상 집계하지 않는다.
 */
const KEY = "va-disable";

function readOptOut(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("notrack");
    if (q === "1") localStorage.setItem(KEY, "true");
    if (q === "0") localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
}

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  if (readOptOut()) return null;
  const path = new URL(event.url).pathname;
  if (path.startsWith("/admin") || path.startsWith("/preview")) return null;
  return event;
}

export default function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
