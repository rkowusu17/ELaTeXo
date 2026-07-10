import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ELaTeXo — AI Mathematical OCR Engine",
  description:
    "Convert mathematical expressions, handwritten equations, PDFs and scanned textbooks into perfect LaTeX. Powered by the Texo CNN model with 20M+ parameters.",
  keywords: [
    "LaTeX OCR",
    "mathematical OCR",
    "equation recognition",
    "AI math",
    "pix2tex",
    "PDF to LaTeX",
  ],
  authors: [{ name: "ELaTeXo" }],
  openGraph: {
    title: "ELaTeXo — AI Mathematical OCR Engine",
    description:
      "Convert mathematical expressions into perfect LaTeX instantly.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <link rel="icon" href="/icon.svg" />
      <body className="antialiased">{children}</body>
    </html>
  );
}
