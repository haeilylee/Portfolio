import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 글 주소 변경 — 예전 링크로 들어와도 새 주소로 보낸다
  async redirects() {
    return [{ source: "/projects/astra", destination: "/projects/aiagent", permanent: true }];
  },
};

export default nextConfig;
