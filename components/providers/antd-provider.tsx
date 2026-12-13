"use client";

import React, { type PropsWithChildren } from "react";
import { App, ConfigProvider, theme as antdTheme } from "antd";
import enUS from "antd/locale/en_US";
import esES from "antd/locale/es_ES";
import jaJP from "antd/locale/ja_JP";
import zhCN from "antd/locale/zh_CN";
import zhTW from "antd/locale/zh_TW";

import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import type { SupportedLocale } from "@/i18n/locale";
import { STINGYMOUSE_PALETTE, STINGYMOUSE_RADIUS } from "@/lib/theme-tokens";

function getAntdLocale(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return esES;
    case "zh-Hant":
      return zhTW;
    case "zh-Hans":
      return zhCN;
    case "ja":
      return jaJP;
    default:
      return enUS;
  }
}

export default function AntdProvider({ children }: PropsWithChildren) {
  const { isDark } = useTheme();
  const { locale } = useLocale();

  const themeConfig = React.useMemo(
    () => ({
      algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: isDark
          ? STINGYMOUSE_PALETTE.brand400
          : STINGYMOUSE_PALETTE.brand500,
        colorInfo: STINGYMOUSE_PALETTE.brand500,
        colorSuccess: STINGYMOUSE_PALETTE.accentEmerald,
        colorWarning: STINGYMOUSE_PALETTE.accentAmber,
        colorError: STINGYMOUSE_PALETTE.accentCoral,
        colorLink: isDark
          ? STINGYMOUSE_PALETTE.brand300
          : STINGYMOUSE_PALETTE.brand600,
        colorLinkHover: isDark
          ? STINGYMOUSE_PALETTE.brand200
          : STINGYMOUSE_PALETTE.brand500,
        colorBgBase: isDark ? "#081417" : "#f4fafa",
        colorBgContainer: isDark ? "#0e2025" : "#ffffff",
        colorBgElevated: isDark ? "#132a30" : "#ffffff",
        colorBorder: isDark ? "#1f3d44" : STINGYMOUSE_PALETTE.neutral200,
        colorBorderSecondary: isDark ? "#173036" : "#e5f1f1",
        colorText: isDark ? "#e6f4f4" : STINGYMOUSE_PALETTE.neutral900,
        colorTextSecondary: isDark ? "#9cb8be" : STINGYMOUSE_PALETTE.neutral500,
        borderRadius: STINGYMOUSE_RADIUS.md,
        borderRadiusSM: STINGYMOUSE_RADIUS.sm,
        borderRadiusLG: STINGYMOUSE_RADIUS.lg,
        borderRadiusXS: STINGYMOUSE_RADIUS.xs,
        fontFamily:
          'var(--font-sans), "Inter", "Avenir Next", "Segoe UI", system-ui, sans-serif',
      },
      components: {
        Button: {
          controlHeight: 40,
          fontWeight: 600,
          borderRadius: STINGYMOUSE_RADIUS.md,
          borderRadiusLG: STINGYMOUSE_RADIUS.md,
          borderRadiusSM: STINGYMOUSE_RADIUS.sm,
          primaryShadow: "none",
        },
        Input: {
          controlHeight: 40,
          activeBorderColor: STINGYMOUSE_PALETTE.brand500,
          hoverBorderColor: STINGYMOUSE_PALETTE.brand400,
          borderRadius: STINGYMOUSE_RADIUS.md,
          borderRadiusLG: STINGYMOUSE_RADIUS.md,
        },
        Select: {
          borderRadius: STINGYMOUSE_RADIUS.md,
          borderRadiusLG: STINGYMOUSE_RADIUS.md,
        },
        Card: {
          borderRadiusLG: STINGYMOUSE_RADIUS.lg,
        },
        Modal: {
          borderRadiusLG: STINGYMOUSE_RADIUS.lg,
        },
        Drawer: {
          colorBgElevated: isDark ? "#0d1d21" : "#ffffff",
        },
        Tabs: {
          inkBarColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand500,
          itemSelectedColor: isDark
            ? STINGYMOUSE_PALETTE.brand300
            : STINGYMOUSE_PALETTE.brand600,
          itemHoverColor: isDark
            ? STINGYMOUSE_PALETTE.brand300
            : STINGYMOUSE_PALETTE.brand500,
        },
      },
    }),
    [isDark],
  );

  return (
    <ConfigProvider theme={themeConfig} locale={getAntdLocale(locale)}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
