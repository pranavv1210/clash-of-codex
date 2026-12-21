import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import "@/styles/landing.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Clash of Codex — Your Codebase. Your World. Your Empire.",
  description: "Transform your GitHub repositories into living, explorable 3D cities.",
  applicationName: "Clash of Codex",\n  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/favicon.svg" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${manrope.variable} ${jetbrains.variable}`}><body>{children}</body></html>;
}
