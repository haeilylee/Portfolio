import { redirect } from "next/navigation";

/** /preview/overview → 시안 A, 신한투자증권 글(프로토타입 연결이 있는 글) */
export default function OverviewPreviewIndex() {
  redirect("/preview/overview/a?p=shinhan-investment");
}
