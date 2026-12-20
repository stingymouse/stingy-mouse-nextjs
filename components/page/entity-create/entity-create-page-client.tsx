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
          label: messages.tabs.brand,
          children: <BrandSavePageClient showIntro={false} submissionMode={submissionMode} />,
        },
        {
          key: "site",
          label: messages.tabs.site,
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
    messages.tabs.brand,
    messages.tabs.event,
    messages.tabs.item,
    messages.tabs.news,
    messages.tabs.request,
    messages.tabs.site,
    submissionMode,
  ]);

  const tabKeys = new Set(tabs.map((tab) => tab.key));
  const activeTab = supportedTabs.has(initialTab) && tabKeys.has(initialTab)
    ? initialTab
    : tabs[0]?.key ?? "news";

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="sm-card p-5 sm:p-6">
        {!canManageCatalog ? (
          <div className="mb-5 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]/55 px-4 py-3.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
            {messages.requestModeNotice}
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
          className="[&_.ant-tabs-nav::before]:border-[var(--sm-border)] [&_.ant-tabs-tab]:font-semibold"
        />
      </div>
    </section>
  );
}
