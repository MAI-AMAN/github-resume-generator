import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SITE_NAME } from "@/lib/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const description = "Turn your resume, LinkedIn and GitHub into a portfolio website you can download.";

export const metadata: Metadata = {
  title: SITE_NAME,
  description,
  openGraph: {
    title: SITE_NAME,
    description,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: SITE_NAME,
    description,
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
        className={`${geistSans.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
