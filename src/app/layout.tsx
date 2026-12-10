import type { Metadata } from "next";
import { Barlow_Condensed, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Titoli e numeri "da tabellone".
const display = Barlow_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Usato solo per piccoli frammenti di codice: niente preload.
  preload: false,
});

export const metadata: Metadata = {
  title: "FC Chaos — Generatore di Imprevisti",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={`dark ${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background">
        {/* Visibile solo nell'app desktop (altezza da Window Controls Overlay). */}
        <div className="app-titlebar" aria-hidden />
        {children}
      </body>
    </html>
  );
}
