"use client";

import Link from "next/link";

export const RETURN_TO_LIST = "pd-return-to-list";

/**
 * 상세 → 홈 목록으로 돌아가는 링크. 홈(sketch-home)이 이 표시를 보고 인트로 없이
 * 캐릭터가 상단에 붙은 목록 화면을 첫 프레임부터 그린다. scroll={false}: Next가 맨 위로 올리지 않게.
 */
export default function ListLink({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <Link
      href="/"
      scroll={false}
      style={style}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // 새 탭 열기는 제외
        try {
          sessionStorage.setItem(RETURN_TO_LIST, "1");
        } catch {}
      }}
    >
      {children}
    </Link>
  );
}
