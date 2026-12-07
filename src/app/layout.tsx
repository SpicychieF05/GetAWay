import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { GlobalErrorCatcher } from "@/components/GlobalErrorCatcher";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GetAWay",
  description: "AI-proctored interview workspace by GetAWay",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={geist.variable} suppressHydrationWarning>
        <GlobalErrorCatcher />
        {children}
        <Toaster theme="dark" position="top-right" />
      </body>
    </html>
  );
}
