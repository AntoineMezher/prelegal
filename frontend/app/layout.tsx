import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AppHeader from "@/components/AppHeader";
import { UserProvider } from "@/lib/user";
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
  title: "Prelegal",
  description: "Draft standard legal agreements by chatting with an AI assistant.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <UserProvider>
          <AppHeader />
          {children}
          <footer className="border-t border-zinc-200 bg-white">
            <p className="mx-auto max-w-7xl px-6 py-4 text-xs text-muted">
              Documents created with Prelegal are drafts and are subject to legal review. Prelegal does not give legal
              advice. Templates by Common Paper, used under CC BY 4.0.
            </p>
          </footer>
        </UserProvider>
      </body>
    </html>
  );
}
