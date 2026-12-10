import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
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
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background">
        {/* Visibile solo nell'app desktop (altezza da Window Controls Overlay). */}
        <div className="app-titlebar" aria-hidden>
          <span className="text-xs font-semibold tracking-wide text-slate-400">
            FC <span className="text-primary">Chaos</span>
          </span>
        </div>
        {children}
      </body>
    </html>
  );
}
