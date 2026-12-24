import type { Metadata } from "next";
import { JetBrains_Mono, Lilita_One, Nunito_Sans } from "next/font/google";
import "@/styles/globals.css";
import "@/styles/landing.css";
import "@/styles/stitch-game.css";

const lilita = Lilita_One({ weight: "400", subsets: ["latin"], variable: "--font-lilita", display: "swap" });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Clash of Codex — Build Your Kingdom. Command Your AI Army.",
  description: "A living software-engineering kingdom where GitHub repositories become worlds and AI agents become your workforce.",
  applicationName: "Clash of Codex",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/favicon.svg" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lilita.variable} ${nunito.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  );
}