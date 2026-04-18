import type { Metadata } from "next";
import "./globals.css";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import GlobalHeader from "@/components/page/header";
import GlobalFooter from "@/components/page/footer";
import AntdProvider from "@/components/providers/antd-provider";

export const metadata: Metadata = {
  title: "StingyMouse",
  description: "Next.js migration for the StingyMouse frontend.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AntdRegistry>
          <AntdProvider>
            <GlobalHeader />
            <main className="mx-auto min-h-[calc(100vh-20rem)] w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
              {children}
            </main>
            <GlobalFooter />
          </AntdProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
