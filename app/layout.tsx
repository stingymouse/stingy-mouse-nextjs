import type { Metadata } from "next";
import "./globals.css";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import GlobalHeader from "@/components/page/header";
import GlobalFooter from "@/components/page/footer";
import AntdProvider from "@/components/providers/antd-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import {
  GlobalLoadingBar,
  GlobalLoadingProvider,
} from "@/components/providers/global-loading-provider";
import { getRequestLocale } from "@/i18n/get-request-locale";

export const metadata: Metadata = {
  title: {
    default: "StingyMouse — Deal Tracking & Price Analytics",
    template: "%s | StingyMouse",
  },
  description:
    "Track deals, compare historical pricing, watch items, and explore brand and store analytics on StingyMouse.",
  icons: {
    icon: [
      { url: "/assets/theme-mouse/favicon.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: ["/assets/theme-mouse/favicon.png"],
    apple: [
      { url: "/assets/theme-mouse/favicon.png", sizes: "32x32", type: "image/png" },
    ],
  },
  openGraph: {
    siteName: "StingyMouse",
    type: "website",
    title: "StingyMouse — Deal Tracking & Price Analytics",
    description:
      "Track deals, compare historical pricing, watch items, and explore brand and store analytics on StingyMouse.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();

  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="antialiased">
        <AntdRegistry>
          <AntdProvider>
            <GlobalLoadingProvider>
              <LocaleProvider initialLocale={locale}>
                <AuthProvider>
                  <a href="#main-content" className="skip-to-content">
                    {locale === "zh-Hant" ? "跳至主要內容" : "Skip to main content"}
                  </a>
                  <GlobalHeader />
                  <GlobalLoadingBar />
                  <main
                    id="main-content"
                    tabIndex={-1}
                    className="mx-auto min-h-[calc(100vh-20rem)] w-full max-w-7xl px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8 lg:py-10"
                  >
                    {children}
                  </main>
                  <GlobalFooter />
                </AuthProvider>
              </LocaleProvider>
            </GlobalLoadingProvider>
          </AntdProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
