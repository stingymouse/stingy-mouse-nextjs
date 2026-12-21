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
          : STINGYMOUSE_PALETTE.brand700,
        colorInfo: STINGYMOUSE_PALETTE.brand500,
        colorSuccess: isDark ? "#4ade80" : STINGYMOUSE_PALETTE.accentEmerald,
        colorWarning: isDark ? "#fbbf24" : STINGYMOUSE_PALETTE.accentAmber,
        colorError: isDark ? "#f87171" : STINGYMOUSE_PALETTE.accentCoral,
        colorLink: isDark
          ? STINGYMOUSE_PALETTE.brand400
          : STINGYMOUSE_PALETTE.brand700,
        colorLinkHover: isDark
          ? STINGYMOUSE_PALETTE.brand300
          : STINGYMOUSE_PALETTE.brand600,
        colorBgBase: isDark ? "#091114" : STINGYMOUSE_PALETTE.neutral50,
        colorBgContainer: isDark ? "#101b1f" : "#ffffff",
        colorBgElevated: isDark ? "#162429" : "#ffffff",
        colorBorder: isDark ? "#23373d" : STINGYMOUSE_PALETTE.neutral200,
        colorBorderSecondary: isDark ? "#1a2a2f" : "#e7efed",
        colorText: isDark ? "#edf5f4" : STINGYMOUSE_PALETTE.neutral900,
        colorTextSecondary: isDark ? "#b9cfd1" : STINGYMOUSE_PALETTE.neutral500,
        colorTextTertiary: isDark ? "#8fa8ab" : STINGYMOUSE_PALETTE.neutral500,
        colorTextDescription: isDark ? "#a3bcbf" : STINGYMOUSE_PALETTE.neutral500,
        colorTextPlaceholder: isDark ? "#8fa8ab" : STINGYMOUSE_PALETTE.neutral500,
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
          colorBgElevated: isDark ? "#101b1f" : "#ffffff",
        },
        Tabs: {
          inkBarColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand700,
          itemSelectedColor: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand700,
          itemHoverColor: isDark
            ? STINGYMOUSE_PALETTE.brand300
            : STINGYMOUSE_PALETTE.brand600,
        },
        Switch: {
          colorPrimary: isDark
            ? STINGYMOUSE_PALETTE.brand400
            : STINGYMOUSE_PALETTE.brand700,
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
