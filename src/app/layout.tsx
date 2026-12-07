import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/nav";
import SiteAnalytics from "@/components/site-analytics";

export const metadata: Metadata = {
  title: "Hakyeong Lee",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        <Nav />
        <main style={{ paddingTop: "var(--nav-h)" }}>
          {children}
        </main>
        <SiteAnalytics />
      </body>
    </html>
  );
}
