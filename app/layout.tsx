import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import GlobalHeader from "@/components/page/header";
import GlobalFooter from "@/components/page/footer";
import AntdProvider from "@/components/providers/antd-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import {
  GlobalLoadingBar,
  GlobalLoadingProvider,
} from "@/components/providers/global-loading-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { getRequestTheme } from "@/lib/get-request-theme";
import { THEME_INIT_SCRIPT } from "@/lib/theme-tokens";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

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
  const [locale, { preference, initialResolved }] = await Promise.all([
    getRequestLocale(),
    getRequestTheme(),
  ]);
  const common = getCommonMessages(locale);

  return (
    <html
      lang={locale}
      data-theme={initialResolved}
      data-theme-pref={preference}
      className={[
        plusJakartaSans.variable,
        jetBrainsMono.variable,
        initialResolved === "dark" ? "dark" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <AntdRegistry layer>
          <ThemeProvider
            initialPreference={preference}
            initialResolved={initialResolved}
          >
            <LocaleProvider initialLocale={locale}>
              <AntdProvider>
                <GlobalLoadingProvider>
                  <AuthProvider>
                    <a href="#main-content" className="skip-to-content">
                      {common.header.skipToContent}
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
                </GlobalLoadingProvider>
              </AntdProvider>
            </LocaleProvider>
          </ThemeProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
