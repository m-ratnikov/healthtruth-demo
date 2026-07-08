import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

// Poppins - the design system's typeface (rounded geometric sans) throughout.
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lab Extraction Trust Layer",
  description:
    "A bad extraction never reaches a chart. Demonstration of a reliability architecture for AI-extracted lab results.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
