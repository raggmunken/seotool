import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEO Analyzer - Free On-Page SEO Analysis Tool",
  description:
    "Analyze any website's on-page SEO for free. Get instant scores, find issues, and get actionable tips to improve your search engine rankings.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
