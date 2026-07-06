import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hukuk Bürosu Yönetim Sistemi",
  description: "Hukuk bürosu dosya ve iş takip sistemi",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
