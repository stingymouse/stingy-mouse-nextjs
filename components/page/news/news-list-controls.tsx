"use client";

import { useRouter } from "next/navigation";
import { ConfigProvider, Flex, Select, Switch, Typography } from "antd";

import { startGlobalLoading } from "@/lib/global-loading-events";

type NewsListControlsProps = {
  sortOptions: Array<{
    label: string;
    href: string;
    active: boolean;
  }>;
  groupLabel: string;
  updatesLabel: string;
  onLabel: string;
  offLabel: string;
  toggleHref: string;
  includeCrawled: boolean;
};

export function NewsListControls({
  sortOptions,
  groupLabel,
  updatesLabel,
  onLabel,
  offLabel,
  toggleHref,
  includeCrawled,
}: NewsListControlsProps) {
  const router = useRouter();
  const activeOption = sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;

  return (
    <div
      data-component="NewsListControls"
      className="w-full rounded-xl border border-[#cfeeed] bg-[linear-gradient(180deg,rgba(255,255,255,0.94),rgba(244,252,252,0.96))] p-4 shadow-[0_18px_36px_rgba(0,179,179,0.08)] backdrop-blur"
    >
      <div className="flex flex-wrap items-end gap-4 lg:flex-nowrap">
        <Flex vertical gap={8} className="w-full sm:min-w-[14rem] sm:flex-1">
          <Typography.Text
            type="secondary"
            style={{ fontSize: 14, fontWeight: 600, letterSpacing: "0.04em" }}
          >
            {groupLabel}
          </Typography.Text>
          <Select
            value={activeOption?.href}
            aria-label={groupLabel}
            onChange={(href) => {
              if (href && href !== activeOption?.href) {
                startGlobalLoading();
                router.push(href, { scroll: false });
              }
            }}
            options={sortOptions.map((option) => ({
              value: option.href,
              label: option.label,
            }))}
            className={[
              "w-full",
              "[&_.ant-select-selector]:!h-12",
              "[&_.ant-select-selector]:!border-2",
              "[&_.ant-select-selector]:!border-[#cfe3e6]",
              "[&_.ant-select-selector]:!bg-white",
              "[&_.ant-select-selector]:!px-3",
              "[&_.ant-select-selector]:!shadow-none",
              "[&_.ant-select-selection-item]:!self-center",
              "[&_.ant-select-selection-item]:!text-sm",
              "[&_.ant-select-selection-item]:!font-medium",
              "[&_.ant-select-selection-item]:!text-slate-800",
            ].join(" ")}
            popupMatchSelectWidth
          />
        </Flex>

        <Flex vertical gap={8}>
          <Typography.Text
            type="secondary"
            style={{ fontSize: 14, fontWeight: 600, letterSpacing: "0.04em" }}
          >
            {updatesLabel}
          </Typography.Text>
          <Flex align="center" gap={12}>
            <ConfigProvider
              theme={{
                components: {
                  Switch: {
                    trackHeight: 34,
                    trackMinWidth: 60,
                    trackPadding: 4,
                    handleSize: 26,
                  },
                },
              }}
            >
              <Switch
                checked={includeCrawled}
                aria-label={updatesLabel}
                className="auto-posted-switch"
                onChange={(checked) => {
                  try {
                    window.localStorage.setItem(
                      "StingyMouse-Get-Mouse-Update",
                      checked ? "true" : "false",
                    );
                  } catch {
                    // ignore storage errors
                  }
                  startGlobalLoading();
                  router.push(toggleHref, { scroll: false });
                }}
              />
            </ConfigProvider>
            <Typography.Text>{includeCrawled ? onLabel : offLabel}</Typography.Text>
          </Flex>
        </Flex>
      </div>
    </div>
  );
}
