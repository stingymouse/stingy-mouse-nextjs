"use client";

import Link from "next/link";
import { Checkbox, Form, Input, Select, Tooltip } from "antd";

import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { SaveEditorSection } from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { isHttpUrl } from "@/lib/entity-image-files";
import {
  DEFAULT_SUPPORTED_SCRAPE_SITES,
  matchSupportedScrapeSite,
  type SupportedScrapeSite,
} from "@/lib/scrape-targets";

type LookupOption = {
  value: string;
  label: string;
};

type ConditionOption = LookupOption;

type NewsBasicsSectionProps = {
  isEditing: boolean;
  isDiscussion?: boolean;
  discussionLabel?: string;
  discussionHint?: string;
  onDiscussionChange?: (checked: boolean) => void;
  titleLabel: string;
  titlePlaceholder: string;
  titleRequired: string;
  ratingLabel: string;
  ratingRequired: string;
  linkLabel: string;
  linkPlaceholder: string;
  linkRequired: string;
  linkInvalid: string;
  priceLabel: string;
  priceRequired: string;
  shippingLabel: string;
  shippingRequired: string;
  formalPriceLabel: string;
  formalShippingLabel: string;
  bulkDealLabel: string;
  bulkQuantityLabel: string;
  bulkQuantityRequired: string;
  currentRating: number | undefined;
  onRatingChange: (value: number) => void;
  supportedScrapeSites?: SupportedScrapeSite[];
  sectionTitle: string;
};

type NewsAssociationsSectionProps = {
  sectionTitle: string;
  isDiscussion?: boolean;
  conditionLabel: string;
  conditionRequired: string;
  conditionOptions: ConditionOption[];
  buyingConditionLabel: string;
  buyingConditionPlaceholder: string;
  userTypeOptions: LookupOption[];
  siteLabel: string;
  siteCreateLinkLabel: string;
  siteRequired: string;
  sitePlaceholder: string;
  itemLabel: string;
  itemCreateLinkLabel: string;
  itemRequired: string;
  itemPlaceholder: string;
  eventLabel: string;
  eventCreateLinkLabel: string;
  eventPlaceholder: string;
  siteOptions: LookupOption[];
  itemOptions: LookupOption[];
  eventOptions: LookupOption[];
  siteSearchLoading: boolean;
  itemSearchLoading: boolean;
  eventSearchLoading: boolean;
  searchingLabel: string;
  typeMoreToSearchLabel: string;
  onSiteSearch: (value: string) => void;
  onItemSearch: (value: string) => void;
  onEventSearch: (value: string) => void;
};

type NewsTimingSectionProps = {
  sectionTitle: string;
  startLabel: string;
  timedLabel: string;
  endLabel: string;
  timed: boolean | undefined;
  startRequired: string;
  endRequired: string;
  endAfterStart: string;
  getStartValue: () => string | undefined;
};

type NewsExtrasSectionProps = {
  sectionTitle: string;
  incentiveAmountLabel: string;
  ymmvLabel: string;
  incentiveInfoLabel: string;
  incentiveInfoPlaceholder: string;
  incentiveAmount: string | undefined;
  descriptionLabel: string;
  descriptionRequired: string;
  descriptionPlaceholder: string;
  imagesLabel: string;
  uploadHint: string;
  uploadButton: string;
  uploadTypeError: string;
  uploadSizeError: string;
  mediaFiles: import("antd").UploadFile[];
  onMediaChange: (files: import("antd").UploadFile[]) => void;
};

function createNonNegativeNumberValidator(errorMessage: string) {
  return (_: unknown, value: unknown) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return Promise.resolve();
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0
      ? Promise.resolve()
      : Promise.reject(new Error(errorMessage));
  };
}

function createPositiveIntegerValidator(errorMessage: string) {
  return (_: unknown, value: unknown) => {
    if (value === undefined || value === null || String(value).trim() === "") {
      return Promise.resolve();
    }
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 1
      ? Promise.resolve()
      : Promise.reject(new Error(errorMessage));
  };
}

export const validateNonNegativeNumber = createNonNegativeNumberValidator(
  "Enter a valid non-negative number.",
);

export const validatePositiveInteger = createPositiveIntegerValidator(
  "Enter a whole number of at least 1.",
);

export function NewsBasicsSection({
  isEditing,
  isDiscussion = false,
  discussionLabel,
  discussionHint,
  onDiscussionChange,
  titleLabel,
  titlePlaceholder,
  titleRequired,
  ratingLabel,
  ratingRequired,
  linkLabel,
  linkPlaceholder,
  linkRequired,
  linkInvalid,
  priceLabel,
  priceRequired,
  shippingLabel,
  shippingRequired,
  formalPriceLabel,
  formalShippingLabel,
  bulkDealLabel,
  bulkQuantityLabel,
  bulkQuantityRequired,
  currentRating,
  onRatingChange,
  supportedScrapeSites = DEFAULT_SUPPORTED_SCRAPE_SITES,
  sectionTitle,
}: NewsBasicsSectionProps) {
  const locale = useLocaleOrDefault();
  const { fields: newsSaveFields, validation: newsSaveValidation } =
    getAppMessages(locale).newsSave;
  const nonNegativeValidator = createNonNegativeNumberValidator(
    newsSaveValidation.nonNegativeNumber,
  );
  const positiveIntegerValidator = createPositiveIntegerValidator(
    newsSaveValidation.positiveInteger,
  );

  return (
    <SaveEditorSection step="01" title={sectionTitle}>
      {discussionLabel ? (
        <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5 md:col-span-2">
          <Form.Item name="is_discussion" valuePropName="checked" className="!mb-0">
            <Checkbox onChange={(event) => onDiscussionChange?.(event.target.checked)}>
              <span className="font-semibold text-[var(--sm-text)]">
                {discussionLabel}
              </span>
            </Checkbox>
          </Form.Item>
          {discussionHint ? (
            <p className="mt-1 pl-6 text-xs text-[var(--sm-text-muted)]">
              {discussionHint}
            </p>
          ) : null}
        </div>
      ) : null}

      {isEditing || isDiscussion ? (
        <Form.Item
          name="title"
          label={titleLabel}
          className="md:col-span-2"
          rules={[{ required: true, message: titleRequired }]}
        >
          <Input size="large" placeholder={titlePlaceholder} />
        </Form.Item>
      ) : (
        <div className="grid gap-3 md:col-span-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <Form.Item
            name="title"
            label={titleLabel}
            rules={[{ required: true, message: titleRequired }]}
          >
            <Input size="large" placeholder={titlePlaceholder} />
          </Form.Item>

          <Form.Item
            name="rating"
            label={ratingLabel}
            className="md:justify-self-end"
            rules={[{ required: true, message: ratingRequired }]}
          >
            <MouseRatingInput value={currentRating ?? 4} onChange={onRatingChange} />
          </Form.Item>
        </div>
      )}

      <Form.Item
        name="link"
        label={linkLabel}
        className="md:col-span-2"
        rules={[
          ...(!isDiscussion ? [{ required: true, message: linkRequired }] : []),
          {
            validator: (_, value: string | undefined) =>
              !value || isHttpUrl(value)
                ? Promise.resolve()
                : Promise.reject(new Error(linkInvalid)),
          },
        ]}
      >
        <Input size="large" placeholder={linkPlaceholder} />
      </Form.Item>

      {!isEditing && !isDiscussion ? (
        <Form.Item
          noStyle
          shouldUpdate={(prev, cur) => prev.link !== cur.link}
        >
          {({ getFieldValue }) => {
            const currentLink = getFieldValue("link") as string | undefined;
            const supported = Boolean(
              matchSupportedScrapeSite(currentLink, supportedScrapeSites),
            );
            const checkbox = (
              <Form.Item
                name="enable_scraping"
                valuePropName="checked"
                className="!mb-0"
              >
                <Checkbox disabled={!supported}>
                  {newsSaveFields.enableScrapingLabel}
                </Checkbox>
              </Form.Item>
            );

            return (
              <div className="md:col-span-2">
                <Tooltip
                  title={
                    supported
                      ? undefined
                      : newsSaveFields.scrapingUnavailableTooltip
                  }
                >
                  <span className="inline-block">{checkbox}</span>
                </Tooltip>
              </div>
            );
          }}
        </Form.Item>
      ) : null}

      <Form.Item
        name="price"
        label={priceLabel}
        rules={[
          ...(!isDiscussion ? [{ required: true, message: priceRequired }] : []),
          { validator: nonNegativeValidator },
        ]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="shipping"
        label={shippingLabel}
        rules={[
          ...(!isDiscussion ? [{ required: true, message: shippingRequired }] : []),
          { validator: nonNegativeValidator },
        ]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="formal_price"
        label={formalPriceLabel}
        rules={[{ validator: nonNegativeValidator }]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="formal_shipping"
        label={formalShippingLabel}
        rules={[{ validator: nonNegativeValidator }]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <Form.Item name="bulk_deal" valuePropName="checked" className="!mb-0">
          <Checkbox>{bulkDealLabel}</Checkbox>
        </Form.Item>
        <Form.Item
          noStyle
          shouldUpdate={(prev, cur) => prev.bulk_deal !== cur.bulk_deal}
        >
          {({ getFieldValue }) =>
            getFieldValue("bulk_deal") ? (
              <Form.Item
                name="bulk_quantity"
                label={bulkQuantityLabel}
                className="!mb-0 min-w-[12rem]"
                rules={[
                  { required: true, message: bulkQuantityRequired },
                  { validator: positiveIntegerValidator },
                ]}
              >
                <Input size="large" inputMode="numeric" />
              </Form.Item>
            ) : null
          }
        </Form.Item>
      </div>
    </SaveEditorSection>
  );
}

export function NewsAssociationsSection({
  sectionTitle,
  isDiscussion = false,
  conditionLabel,
  conditionRequired,
  conditionOptions,
  buyingConditionLabel,
  buyingConditionPlaceholder,
  userTypeOptions,
  siteLabel,
  siteCreateLinkLabel,
  siteRequired,
  sitePlaceholder,
  itemLabel,
  itemCreateLinkLabel,
  itemRequired,
  itemPlaceholder,
  eventLabel,
  eventCreateLinkLabel,
  eventPlaceholder,
  siteOptions,
  itemOptions,
  eventOptions,
  siteSearchLoading,
  itemSearchLoading,
  eventSearchLoading,
  searchingLabel,
  typeMoreToSearchLabel,
  onSiteSearch,
  onItemSearch,
  onEventSearch,
}: NewsAssociationsSectionProps) {
  const { profile } = useAuth();
  const signedIn = Boolean(profile);

  return (
    <SaveEditorSection step="02" title={sectionTitle}>
      <Form.Item
        name="condition"
        label={conditionLabel}
        rules={isDiscussion ? [] : [{ required: true, message: conditionRequired }]}
      >
        <Select
          allowClear={isDiscussion}
          size="large"
          options={conditionOptions}
          showSearch={{ optionFilterProp: "label" }}
        />
      </Form.Item>

      <Form.Item name="buying_condition" label={buyingConditionLabel}>
        <Select
          mode="multiple"
          allowClear
          size="large"
          options={userTypeOptions}
          placeholder={buyingConditionPlaceholder}
          showSearch={{ optionFilterProp: "label" }}
        />
      </Form.Item>

      <Form.Item
        name="site"
        label={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{siteLabel}</span>
            {signedIn ? (
              <Link
                href="/entity-create/site"
                className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                {siteCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        }
        rules={isDiscussion ? [] : [{ required: true, message: siteRequired }]}
      >
        <Select
          allowClear
          showSearch={{ filterOption: false, onSearch: onSiteSearch }}
          size="large"
          options={siteOptions}
          placeholder={sitePlaceholder}
          notFoundContent={siteSearchLoading ? searchingLabel : typeMoreToSearchLabel}
          loading={siteSearchLoading}
        />
      </Form.Item>

      <Form.Item
        name="item"
        label={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{itemLabel}</span>
            {signedIn ? (
              <Link
                href="/entity-create/item"
                className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                {itemCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        }
        rules={isDiscussion ? [] : [{ required: true, message: itemRequired }]}
      >
        <Select
          allowClear
          showSearch={{ filterOption: false, onSearch: onItemSearch }}
          size="large"
          options={itemOptions}
          placeholder={itemPlaceholder}
          notFoundContent={itemSearchLoading ? searchingLabel : typeMoreToSearchLabel}
          loading={itemSearchLoading}
        />
      </Form.Item>

      <Form.Item
        name="event"
        label={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{eventLabel}</span>
            {signedIn ? (
              <Link
                href="/entity-create/event"
                className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                {eventCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        }
        className="md:col-span-2"
      >
        <Select
          allowClear
          showSearch={{ filterOption: false, onSearch: onEventSearch }}
          size="large"
          options={eventOptions}
          placeholder={eventPlaceholder}
          notFoundContent={eventSearchLoading ? searchingLabel : typeMoreToSearchLabel}
          loading={eventSearchLoading}
        />
      </Form.Item>
    </SaveEditorSection>
  );
}

export function NewsTimingSection({
  sectionTitle,
  startLabel,
  timedLabel,
  endLabel,
  timed,
  startRequired,
  endRequired,
  endAfterStart,
  getStartValue,
}: NewsTimingSectionProps) {
  return (
    <SaveEditorSection step="03" title={sectionTitle}>
      <div className="grid gap-4 md:col-span-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
        <div className="flex min-h-[2.5rem] items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 md:mt-7">
          <Form.Item name="timed" valuePropName="checked" className="!mb-0">
            <Checkbox>{timedLabel}</Checkbox>
          </Form.Item>
        </div>

        <Form.Item
          name="start_time"
          label={startLabel}
          rules={[
            {
              validator: (_, value: string | undefined) =>
                !timed || value ? Promise.resolve() : Promise.reject(new Error(startRequired)),
            },
          ]}
        >
          <Input size="large" type="datetime-local" disabled={!timed} />
        </Form.Item>

        <Form.Item
          name="end_time"
          label={endLabel}
          dependencies={["start_time", "timed"]}
          rules={[
            {
              validator: (_, value: string | undefined) => {
                if (!timed) {
                  return Promise.resolve();
                }
                if (!value) {
                  return Promise.reject(new Error(endRequired));
                }
                const startValue = getStartValue();
                if (startValue && new Date(value) < new Date(startValue)) {
                  return Promise.reject(new Error(endAfterStart));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input size="large" type="datetime-local" disabled={!timed} />
        </Form.Item>
      </div>
    </SaveEditorSection>
  );
}

export function NewsExtrasSection({
  sectionTitle,
  incentiveAmountLabel,
  ymmvLabel,
  incentiveInfoLabel,
  incentiveInfoPlaceholder,
  incentiveAmount,
  descriptionLabel,
  descriptionRequired,
  descriptionPlaceholder,
  imagesLabel,
  uploadHint,
  uploadButton,
  uploadTypeError,
  uploadSizeError,
  mediaFiles,
  onMediaChange,
}: NewsExtrasSectionProps) {
  const locale = useLocaleOrDefault();
  const newsSaveCopy = getAppMessages(locale).newsSave;

  return (
    <SaveEditorSection step="04" title={sectionTitle}>
      <div className="grid gap-4 md:col-span-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,1.4fr)] md:items-start">
        <div className="flex min-h-[2.5rem] items-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 md:mt-7">
          <Form.Item name="YMMV" valuePropName="checked" className="!mb-0">
            <Checkbox>{ymmvLabel}</Checkbox>
          </Form.Item>
        </div>

        <Form.Item name="incentive_amount" label={incentiveAmountLabel}>
          <Input size="large" prefix="$" inputMode="decimal" />
        </Form.Item>

        <Form.Item name="incentive_info" label={incentiveInfoLabel}>
          <Input
            size="large"
            disabled={(Number(incentiveAmount) || 0) <= 0}
            placeholder={incentiveInfoPlaceholder}
          />
        </Form.Item>
      </div>

      <div className="md:col-span-2">
        <Form.Item
          name="description"
          label={descriptionLabel}
          rules={[{ required: true, message: descriptionRequired }]}
          className="!mb-0"
        >
          <EmojiTextArea rows={6} placeholder={descriptionPlaceholder} />
        </Form.Item>
      </div>

      <div className="md:col-span-2">
        <EntityImageAssociationField
          label={imagesLabel}
          hint={uploadHint}
          fileList={mediaFiles}
          onChange={onMediaChange}
          uploadButtonLabel={uploadButton}
          invalidUrlMessage={newsSaveCopy.invalidImageUrl}
          uploadTypeError={uploadTypeError}
          uploadSizeError={uploadSizeError}
          externalUrlPlaceholder="https://cdn.example.com/news-image.jpg"
        />
      </div>
    </SaveEditorSection>
  );
}
