import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import "@/components/ui/ui.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Clash of Codex — Your code has a city",
  description: "Turn your GitHub repositories into living, explorable software cities.",
  applicationName: "Clash of Codex",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${manrope.variable} ${jetbrains.variable}`}><body>{children}</body></html>;
}
