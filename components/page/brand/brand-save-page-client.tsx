"use client";

import React from "react";

import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import {
  CatalogEntitySavePage,
  type CatalogEntitySaveConfig,
} from "@/components/page/shared/catalog-entity-save-page";
import {
  type DraftItemFamily,
  ItemFamilyManagementPanel,
} from "@/components/page/shared/item-family-management-panel";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandSavePageClientProps = {
  initialId?: string | null;
  showIntro?: boolean;
  onSubmitted?: (brandId: string) => void;
  onViewBrand?: () => void;
  onSelectTypeStep?: () => void;
  footerAction?: React.ReactNode;
  submissionMode?: "manage" | "request";
  autoPublishOnCreate?: boolean;
  submitActionLabel?: string;
  extraContent?: React.ReactNode;
};

const BRAND_SAVE_CONFIG: CatalogEntitySaveConfig = {
  kind: "brand",
  label: "brand",
  labelCapitalized: "Brand",
  detailRoutePrefix: "/brand-detail",
  apiBasePath: "/brand",
  detailUrlKeys: "url",
  detailImageKeys: "image",
  eyebrow: "Brand Editor",
  manageDescription: "Moderator and admin accounts can maintain brand records here.",
  requestNotice:
    "Your account can fill out the full brand editor here, but submission will be sent as a request for moderator review.",
  identityTitle: "Brand identity & references",
  identityDescription: "Core brand details and optional knowledge-base lookup titles.",
  nameLabel: "Brand name",
  namePlaceholder: "Razer",
  urlLabel: "Official URL",
  wikiPlaceholder: "Razer",
  includeCrunchbase: true,
  externalUrlPlaceholder: "https://cdn.example.com/logo.png",
};

function buildPreviewFamilies(families: DraftItemFamily[]) {
  return families.map((family) => ({
    pkey: family.client_id,
    name: family.name,
    description: family.description ?? "",
    parent_pkey: family.parent_client_id ?? null,
  })) satisfies EntityRecord[];
}

export function BrandSavePageClient({
  initialId = null,
  showIntro = true,
  onSubmitted,
  onViewBrand,
  onSelectTypeStep,
  footerAction,
  submissionMode = "manage",
  autoPublishOnCreate = false,
  submitActionLabel,
  extraContent,
}: BrandSavePageClientProps) {
  const locale = useLocaleOrDefault();
  const brandCopy = getAdminMessages(locale).catalogSave.brand;
  const [draftFamilies, setDraftFamilies] = React.useState<DraftItemFamily[]>([]);
  const isEditing = Boolean(initialId);
  const previewFamilies = React.useMemo(
    () => buildPreviewFamilies(draftFamilies),
    [draftFamilies],
  );
  const previewFamilyId = previewFamilies[0]?.pkey as string | undefined;

  const augmentPayload = React.useCallback(
    (payload: Record<string, unknown>, effectivePkey: string | null) => {
      if (!effectivePkey && draftFamilies.length > 0) {
        payload.families = draftFamilies.map((family) => ({
          client_id: family.client_id,
          name: family.name,
          description: family.description ?? "",
          parent_client_id: family.parent_client_id ?? "",
        }));
      }
    },
    [draftFamilies],
  );

  const extraRequestLines = React.useCallback(
    (effectivePkey: string | null) => {
      const familyLines =
        !effectivePkey && draftFamilies.length > 0
          ? [
              "Product families:",
              ...draftFamilies.map((family) => {
                const parentName = family.parent_client_id
                  ? draftFamilies.find(
                      (candidate) => candidate.client_id === family.parent_client_id,
                    )?.name ?? family.parent_client_id
                  : "(top level)";
                return `- ${family.name} | parent: ${parentName} | description: ${family.description?.trim() || "(none)"}`;
              }),
            ]
          : ["Product families: (none)"];
      return ["", ...familyLines];
    },
    [draftFamilies],
  );

  const resetDraftFamilies = React.useCallback(() => {
    setDraftFamilies([]);
  }, []);

  return (
    <CatalogEntitySavePage
      config={BRAND_SAVE_CONFIG}
      initialId={initialId}
      showIntro={showIntro}
      onSubmitted={onSubmitted}
      onViewEntity={onViewBrand}
      onSelectTypeStep={onSelectTypeStep}
      footerAction={footerAction}
      submissionMode={submissionMode}
      autoPublishOnCreate={autoPublishOnCreate}
      submitActionLabel={submitActionLabel}
      augmentPayload={augmentPayload}
      extraRequestLines={extraRequestLines}
      onResetExtra={resetDraftFamilies}
      renderPreview={(previewEntity) => (
        <BrandDetailPage
          entityId="preview-brand"
          entity={previewEntity}
          families={previewFamilies}
          popularItems={[]}
          latestItems={[]}
          selectedFamilyId={previewFamilyId ?? null}
          selectedYear={null}
          familyItems={[]}
          experiences={null}
          countData={null}
          stats={null}
          latestRatedItems={[]}
          trendData={null}
          keywordNews={null}
          currentView={previewFamilies.length > 0 ? "family" : "info"}
          isPreview
        />
      )}
      extraContent={
        extraContent || !isEditing ? (
          <div className="space-y-5">
            {extraContent}
            {!isEditing ? (
              <ItemFamilyManagementPanel
                mode="draft"
                families={draftFamilies}
                onDraftFamiliesChange={setDraftFamilies}
                title={brandCopy.familyTitle}
                description={brandCopy.familyDraftDescription}
                emptyMessage={brandCopy.familyDraftEmpty}
              />
            ) : null}
          </div>
        ) : null
      }
    />
  );
}
