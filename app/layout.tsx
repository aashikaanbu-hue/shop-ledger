import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shop Ledger Preview",
  description: "Track shop sales, expenses, profits, and daily business insights.",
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
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
