import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Media File Generator",
  description: "Generate placeholder video and audio files",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {children}
      </body>
    </html>
  );
}
