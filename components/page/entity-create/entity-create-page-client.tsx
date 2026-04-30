"use client";

import * as React from "react";
import { Tabs } from "antd";
import { useRouter } from "next/navigation";

import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { RequestPageClient } from "@/components/page/request/request-page-client";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { startGlobalLoading } from "@/lib/global-loading-events";

type EntityCreatePageClientProps = {
  initialTab: string;
};

const supportedTabs = new Set(["news", "item", "event", "request"]);

export function EntityCreatePageClient({
  initialTab,
}: EntityCreatePageClientProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getAppMessages(locale).entityCreate;
  const activeTab = supportedTabs.has(initialTab) ? initialTab : "news";

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-4 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:p-6">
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
          items={[
            {
              key: "news",
              label: messages.tabs.news,
              children: <NewsSavePageClient initialType="news" showIntro={false} />,
            },
            {
              key: "item",
              label: messages.tabs.item,
              children: <ItemSavePageClient initialType="item" showIntro={false} />,
            },
            {
              key: "event",
              label: messages.tabs.event,
              children: <EventCreatePanel embedded />,
            },
            {
              key: "request",
              label: messages.tabs.request,
              children: (
                <RequestPageClient
                  initialType="brand"
                  showIntro={false}
                  showHistory={false}
                />
              ),
            },
          ]}
        />
      </div>
    </section>
  );
}
