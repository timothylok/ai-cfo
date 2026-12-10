import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MobileTabBar, MobileTopBar, Sidebar } from "@/components/Sidebar";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI CFO: financial intelligence for SMEs",
  description: "Turn your accounting data into decisions. Ask questions, forecast cash, model scenarios and generate board packs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <MobileTopBar />
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-8 md:py-6 md:pb-6 lg:px-10">{children}</main>
        </div>
        <MobileTabBar />
      </body>
    </html>
  );
}
