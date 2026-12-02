import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "wrapgitup — your 2026 in code, private repos included",
  description:
    "Unwrap your year on GitHub as a story. Connect GitHub to include the private repos where most of your work actually happened.",
};

export const viewport: Viewport = {
  themeColor: "#0d0a1e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
