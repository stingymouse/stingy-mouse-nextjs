"use client";

import React from "react";

import {
  CatalogEntitySavePage,
  type CatalogEntitySaveConfig,
  type CatalogSaveDraft,
} from "@/components/page/shared/catalog-entity-save-page";
import { SiteDetailPage } from "@/components/page/site/site-detail-page";

type SiteSavePageClientProps = {
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (siteId: string) => void;
  onViewSite?: () => void;
  onSelectTypeStep?: () => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  autoPublishOnUpdate?: boolean;
  submitActionLabel?: string;
  initialDraft?: CatalogSaveDraft | null;
};

const SITE_SAVE_CONFIG: CatalogEntitySaveConfig = {
  kind: "site",
  label: "site",
  labelCapitalized: "Site",
  detailRoutePrefix: "/site-detail",
  apiBasePath: "/site",
  detailUrlKeys: ["url", "website", "domain"],
  detailImageKeys: ["image", "logo"],
  eyebrow: "Site Editor",
  manageDescription: "Moderator and admin accounts can maintain site and store records here.",
  requestNotice:
    "Your account can use this full site editor, but the submission will be sent as a request for moderator review.",
  identityTitle: "Storefront details",
  identityDescription: "Store name, official website, and optional Wikipedia lookup title.",
  nameLabel: "Site name",
  namePlaceholder: "Amazon",
  urlLabel: "Site URL",
  wikiPlaceholder: "Amazon (company)",
  includeAcceptedCardNetworks: true,
  externalUrlPlaceholder: "https://cdn.example.com/site.png",
};

export function SiteSavePageClient({
  onViewSite,
  ...rest
}: SiteSavePageClientProps) {
  return (
    <CatalogEntitySavePage
      {...rest}
      config={SITE_SAVE_CONFIG}
      onViewEntity={onViewSite}
      renderPreview={(previewEntity) => (
        <SiteDetailPage
          entityId="preview-site"
          entity={previewEntity}
          stats={null}
          recentNews={[]}
          currentView="news"
          currentNewsPage={1}
          newsList={null}
          experiences={null}
          countData={null}
          ratingRecords={[]}
          scoreGroup={null}
          analyticsExperiences={null}
          trendData={null}
          keywordNews={null}
          categories={[]}
          selectedCategory={null}
          selectedCategoryItems={[]}
          isPreview
        />
      )}
    />
  );
}
