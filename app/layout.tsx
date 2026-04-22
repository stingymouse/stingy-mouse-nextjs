import type { Metadata } from "next";
import "./globals.css";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { cookies } from "next/headers";
import GlobalHeader from "@/components/page/header";
import GlobalFooter from "@/components/page/footer";
import AntdProvider from "@/components/providers/antd-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import {
  GlobalLoadingBar,
  GlobalLoadingProvider,
} from "@/components/providers/global-loading-provider";
import { DEFAULT_LOCALE, LOCALE_COOKIE_KEY, readCookieLocale } from "@/i18n/locale";

export const metadata: Metadata = {
  title: "StingyMouse",
  description: "Next.js migration for the StingyMouse frontend.",
  icons: {
    icon: [
      { url: "/assets/theme-mouse/favicon.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: ["/assets/theme-mouse/favicon.png"],
    apple: [
      { url: "/assets/theme-mouse/favicon.png", sizes: "32x32", type: "image/png" },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale =
    readCookieLocale(cookieStore.get(LOCALE_COOKIE_KEY)?.value) ?? DEFAULT_LOCALE;

  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="antialiased">
        <AntdRegistry>
          <AntdProvider>
            <GlobalLoadingProvider>
              <LocaleProvider initialLocale={locale}>
                <AuthProvider>
                  <GlobalHeader />
                  <GlobalLoadingBar />
                  <main className="mx-auto min-h-[calc(100vh-20rem)] w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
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
