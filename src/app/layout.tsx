import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BinS AI – Intelligent Agent Solutions | BinS Hub",
  description:
    "BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale intelligent agents and automation systems across education, manufacturing, healthcare, and more.",
  keywords: [
    "BinS AI",
    "BinS Hub",
    "AI Agents",
    "AI Automation",
    "Intelligent Agents",
    "Workflow Automation",
    "Education AI",
    "Manufacturing AI",
    "n8n workflows",
    "AI Consulting",
  ],
  authors: [{ name: "BinS Hub" }],
  icons: {
    icon: "https://binshub.com/wp-content/uploads/2020/06/favicon.png",
  },
  openGraph: {
    title: "BinS AI – Intelligent Agent Solutions",
    description:
      "We don't just advise on AI. We build it, ship it, and scale it.",
    url: "https://ai.binshub.com",
    siteName: "BinS AI",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
