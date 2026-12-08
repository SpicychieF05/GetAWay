import { AccountGate } from "@/components/account/AccountGate";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { GlobalErrorCatcher } from "@/components/GlobalErrorCatcher";

export const metadata: Metadata = {
  title: "GetAWay",
  description: "GetAWay technical interview workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={GeistSans.variable} suppressHydrationWarning>
        <GlobalErrorCatcher />
        <AccountGate>{children}</AccountGate>
        <Toaster theme="dark" position="top-right" />
      </body>
    </html>
  );
}
