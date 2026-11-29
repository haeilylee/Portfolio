import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";

/**
 * content.json을 로컬 파일에만 저장한다(커밋·푸시 없음). dev 서버가 바로 다시 읽어 로컬 미리보기에 반영된다.
 * 운영 반영은 Admin의 "배포" 버튼(/api/admin/deploy POST)에서 커밋·푸시로 따로 한다.
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "로컬 개발 환경에서만 사용 가능해요." }, { status: 403 });
  }
  try {
    const body = await req.json();
    if (!body?.hero || !Array.isArray(body?.projects)) throw new Error("데이터 형식이 올바르지 않아요.");
    await writeFile(join(process.cwd(), "src/data/content.json"), JSON.stringify(body, null, 2) + "\n", "utf-8");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
