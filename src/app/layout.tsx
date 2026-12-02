import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { fraunces, ibmPlexMono, ibmPlexSans } from "@/lib/fonts";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

export const metadata: Metadata = {
  title: {
    default: "AstraMind - Chat with your PDFs",
    template: "%s | AstraMind",
  },
  description:
    "Upload PDFs and ask questions answered with relevant passages from your documents using Gemini-powered retrieval-augmented generation.",
  keywords: [
    "AI",
    "Knowledge Base",
    "RAG",
    "Retrieval Augmented Generation",
    "Chatbot",
    "Document Search",
    "PDF Upload",
    "AI Assistant",
  ],
  authors: [{ name: "AstraMind Team" }],
  creator: "AstraMind",
  publisher: "AstraMind",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
