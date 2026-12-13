"use client";

import * as React from "react";
import { Tabs, type TabsProps } from "antd";
import { useRouter } from "next/navigation";

import { BrandSavePageClient } from "@/components/page/brand/brand-save-page-client";
import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { RequestPageClient } from "@/components/page/request/request-page-client";
import { SiteSavePageClient } from "@/components/page/site/site-save-page-client";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { canModerateEntities } from "@/lib/entity-management";
import { startGlobalLoading } from "@/lib/global-loading-events";

type EntityCreatePageClientProps = {
  initialTab: string;
};

const supportedTabs = new Set(["news", "item", "brand", "site", "event", "request"]);

export function EntityCreatePageClient({
  initialTab,
}: EntityCreatePageClientProps) {
  const router = useRouter();
  const auth = useAuth();
  const { locale } = useLocale();
  const isZh = locale === "zh-Hant";
  const messages = getAppMessages(locale).entityCreate;
  const canManageCatalog = canModerateEntities(auth.profile);
  const canOpenCatalogEditors = Boolean(auth.profile);
  const submissionMode = canManageCatalog ? "manage" : "request";

  const tabs = React.useMemo<NonNullable<TabsProps["items"]>>(() => {
    const nextTabs: NonNullable<TabsProps["items"]> = [
      {
        key: "news",
        label: messages.tabs.news,
        children: <NewsSavePageClient initialType="news" showIntro={false} />,
      },
    ];

    if (canOpenCatalogEditors) {
      nextTabs.push(
        {
          key: "item",
          label: messages.tabs.item,
          children: (
            <ItemSavePageClient
              initialType="item"
              showIntro={false}
              submissionMode={submissionMode}
            />
          ),
        },
        {
          key: "brand",
          label: isZh ? "建立品牌" : "Setup Brand",
          children: <BrandSavePageClient showIntro={false} submissionMode={submissionMode} />,
        },
        {
          key: "site",
          label: isZh ? "建立商家" : "Create Site",
          children: <SiteSavePageClient showIntro={false} submissionMode={submissionMode} />,
        },
        {
          key: "event",
          label: messages.tabs.event,
          children: <EventCreatePanel embedded showIntro={false} submissionMode={submissionMode} />,
        },
      );
    }

    if (!canManageCatalog) {
      nextTabs.push({
        key: "request",
        label: messages.tabs.request,
        children: (
          <RequestPageClient
            initialType="others"
            showIntro={false}
            showHistory={false}
          />
        ),
      });
    }

    return nextTabs;
  }, [
    canOpenCatalogEditors,
    canManageCatalog,
    isZh,
    messages.tabs.event,
    messages.tabs.item,
    messages.tabs.news,
    messages.tabs.request,
    submissionMode,
  ]);

  const tabKeys = new Set(tabs.map((tab) => tab.key));
  const activeTab = supportedTabs.has(initialTab) && tabKeys.has(initialTab)
    ? initialTab
    : tabs[0]?.key ?? "news";

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:p-6">
        {!canManageCatalog ? (
          <div className="mb-4 rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] p-4 text-sm leading-7 text-slate-600">
            {isZh
              ? "一般與進階使用者可使用相同的商品、品牌、商家與活動編輯器，送出後會轉為審核請求，由管理員審核後發佈。"
              : "Standard and prime users can use the same item, brand, site, and event editors here. Their submissions are sent as requests for moderator review instead of being published directly."}
          </div>
        ) : null}
        <Tabs
          activeKey={activeTab}
          onChange={(nextKey) => {
            startGlobalLoading();
            router.push(
              nextKey === "news"
                ? "/entity-create"
                : `/entity-create/${encodeURIComponent(nextKey)}`,
            );
          }}
          items={tabs}
        />
      </div>
    </section>
  );
}
