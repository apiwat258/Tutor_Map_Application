import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Learning Module — Roadmap และแบบทดสอบ",
  description: "เข้าเว็บของผู้เรียน เปิดโมดูล เรียนตาม roadmap ทำแบบทดสอบและทวนด้วยการ์ด",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="antialiased">{children}</body>
    </html>
  );
}
