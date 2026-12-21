import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

const config = [
  {
    ignores: ["coverage/**", ".lighthouseci/**"],
  },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "antd",
              importNames: ["message", "notification"],
              message:
                "Use App.useApp() from 'antd' instead of static message/notification, which mount outside <AntdRegistry layer> and inject unlayered CSS.",
            },
          ],
        },
      ],
    },
  },
];

export default config;
