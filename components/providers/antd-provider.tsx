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
          : STINGYMOUSE_PALETTE.brand600,
        colorInfo: STINGYMOUSE_PALETTE.brand500,
        colorSuccess: isDark ? "#34d399" : STINGYMOUSE_PALETTE.accentEmerald,
        colorWarning: isDark ? "#fbbf24" : STINGYMOUSE_PALETTE.accentAmber,
        colorError: isDark ? "#f87171" : STINGYMOUSE_PALETTE.accentCoral,
        colorLink: isDark
          ? STINGYMOUSE_PALETTE.brand400
          : STINGYMOUSE_PALETTE.brand600,
        colorLinkHover: isDark
          ? STINGYMOUSE_PALETTE.brand300
          : STINGYMOUSE_PALETTE.brand500,
        colorBgBase: isDark ? "#071215" : "#f6fafa",
        colorBgContainer: isDark ? "#0c1c21" : "#ffffff",
        colorBgElevated: isDark ? "#11262c" : "#ffffff",
        colorBorder: isDark ? "#1d3c44" : STINGYMOUSE_PALETTE.neutral200,
        colorBorderSecondary: isDark ? "#152e35" : "#e5f0f0",
        colorText: isDark ? "#eaf6f6" : STINGYMOUSE_PALETTE.neutral900,
        colorTextSecondary: isDark ? "#a7c8cf" : STINGYMOUSE_PALETTE.neutral500,
        colorTextTertiary: isDark ? "#94b5bc" : "#4b656b",
        colorTextDescription: isDark ? "#9ec0c7" : "#4b656b",
        colorTextPlaceholder: isDark ? "#8fb3ba" : "#4b656b",
        borderRadius: STINGYMOUSE_RADIUS.md,
        borderRadiusSM: STINGYMOUSE_RADIUS.sm,
        borderRadiusLG: STINGYMOUSE_RADIUS.lg,
        borderRadiusXS: STINGYMOUSE_RADIUS.xs,
        fontFamily:
          'var(--font-sans), "Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif',
      },
      components: {
        Button: {
          controlHeight: 40,
          controlHeightLG: 44,
          fontWeight: 600,
          borderRadius: STINGYMOUSE_RADIUS.md,
          borderRadiusLG: STINGYMOUSE_RADIUS.md,
          borderRadiusSM: STINGYMOUSE_RADIUS.sm,
          primaryColor: isDark ? STINGYMOUSE_PALETTE.brand950 : "#ffffff",
          primaryShadow: "none",
          defaultShadow: "none",
        },
        Input: {
          controlHeight: 40,
          controlHeightLG: 44,
          activeBorderColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand500,
          hoverBorderColor: isDark
            ? STINGYMOUSE_PALETTE.brand300
            : STINGYMOUSE_PALETTE.brand500,
          borderRadius: STINGYMOUSE_RADIUS.md,
          borderRadiusLG: STINGYMOUSE_RADIUS.md,
        },
        Select: {
          controlHeight: 40,
          controlHeightLG: 44,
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
          colorBgElevated: isDark ? "#0c1c21" : "#ffffff",
        },
        Tabs: {
          inkBarColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand600,
          itemSelectedColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand600,
          itemHoverColor: isDark
            ? STINGYMOUSE_PALETTE.brand300
            : STINGYMOUSE_PALETTE.brand500,
        },
        Switch: {
          colorPrimary: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand600,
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
