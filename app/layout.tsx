import type { Metadata } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { SITE_NAME } from "@/lib/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: SITE_NAME,
  description: "Turn your GitHub profile into a stunning portfolio in seconds with AI-powered insights.",
  openGraph: {
    title: SITE_NAME,
    description: "Turn your GitHub profile into a stunning portfolio in seconds with AI-powered insights.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: SITE_NAME,
    description: "Turn your GitHub profile into a stunning portfolio in seconds with AI-powered insights.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${playfairDisplay.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
