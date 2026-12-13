"use client";

import type { PropsWithChildren } from "react";
import { App, ConfigProvider } from "antd";

const theme = {
  token: {
    colorPrimary: "#00b3b3",
    colorInfo: "#00b3b3",
    colorSuccess: "#00b3b3",
    borderRadius: 8,
    fontFamily: '"Avenir Next", "Segoe UI", sans-serif',
  },
  components: {
    Button: {
      controlHeight: 42,
      fontWeight: 600,
      borderRadius: 8,
    },
    Input: {
      controlHeight: 42,
      activeBorderColor: "#00b3b3",
      hoverBorderColor: "#16c4c4",
      borderRadius: 8,
    },
    Select: {
      borderRadius: 8,
    },
  },
};

export default function AntdProvider({ children }: PropsWithChildren) {
  return (
    <ConfigProvider theme={theme}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
