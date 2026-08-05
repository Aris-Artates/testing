import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "RDC VIII Regional Investment Portal | Eastern Visayas",
    template: "%s | RDC VIII",
  },
  description:
    "Public map and register of programs and projects endorsed to the Regional Development Council VIII, Eastern Visayas — searchable by agency, status, fiscal year, and location.",
  keywords: [
    "RDC VIII",
    "Regional Development Council",
    "Eastern Visayas",
    "Region 8",
    "regional development investment program",
    "government projects Philippines",
  ],
  openGraph: {
    title: "RDC VIII Regional Investment Portal",
    description:
      "Every regional development project in Eastern Visayas, plotted on one public map.",
    type: "website",
    locale: "en_PH",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b3a6f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-PH"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-slate-900">
        <a
          href="#map"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[1000] focus:rounded-lg focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to the investment map
        </a>
        {children}
      </body>
    </html>
  );
}
