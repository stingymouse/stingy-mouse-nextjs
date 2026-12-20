"use client";

import Link from "next/link";
import { Checkbox, Form, Input, Select } from "antd";
import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import { useAuth } from "@/components/providers/auth-provider";

import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { MarkdownEditorPreview } from "@/components/page/shared/markdown-content";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { isHttpUrl } from "@/lib/entity-image-files";

type LookupOption = {
  value: string;
  label: string;
};

type ConditionOption = LookupOption;

type NewsBasicsSectionProps = {
  isEditing: boolean;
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
  sectionTitle: string;
};

type NewsAssociationsSectionProps = {
  sectionTitle: string;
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
  descriptionPreview: string | undefined;
  imagesLabel: string;
  uploadHint: string;
  uploadButton: string;
  uploadTypeError: string;
  uploadSizeError: string;
  mediaFiles: import("antd").UploadFile[];
  onMediaChange: (files: import("antd").UploadFile[]) => void;
};

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="md:col-span-2">
      <h2 className="mb-3 text-base font-semibold text-slate-900">{title}</h2>
    </div>
  );
}

export function validateNonNegativeNumber(_: unknown, value: unknown) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return Promise.resolve();
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0
    ? Promise.resolve()
    : Promise.reject(new Error("Enter a valid non-negative number."));
}

export function validatePositiveInteger(_: unknown, value: unknown) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return Promise.resolve();
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1
    ? Promise.resolve()
    : Promise.reject(new Error("Enter a whole number of at least 1."));
}

export function NewsBasicsSection({
  isEditing,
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
  sectionTitle,
}: NewsBasicsSectionProps) {
  return (
    <>
      <SectionHeading title={sectionTitle} />

      {isEditing ? (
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
          { required: true, message: linkRequired },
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

      <Form.Item
        name="price"
        label={priceLabel}
        rules={[
          { required: true, message: priceRequired },
          { validator: validateNonNegativeNumber },
        ]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item name="bulk_deal" valuePropName="checked">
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
              rules={[
                { required: true, message: bulkQuantityRequired },
                { validator: validatePositiveInteger },
              ]}
            >
              <Input size="large" inputMode="numeric" />
            </Form.Item>
          ) : null
        }
      </Form.Item>

      <Form.Item
        name="shipping"
        label={shippingLabel}
        rules={[
          { required: true, message: shippingRequired },
          { validator: validateNonNegativeNumber },
        ]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="formal_price"
        label={formalPriceLabel}
        rules={[{ validator: validateNonNegativeNumber }]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="formal_shipping"
        label={formalShippingLabel}
        rules={[{ validator: validateNonNegativeNumber }]}
      >
        <Input size="large" prefix="$" inputMode="decimal" />
      </Form.Item>
    </>
  );
}

export function NewsAssociationsSection({
  sectionTitle,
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
  // The create links lead to authenticated flows, so guests never see them —
  // the save form itself is already disabled without a session.
  const { profile } = useAuth();
  const signedIn = Boolean(profile);

  return (
    <>
      <div className="md:col-span-2">
        <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">{sectionTitle}</h2>
      </div>

      <Form.Item
        name="condition"
        label={conditionLabel}
        rules={[{ required: true, message: conditionRequired }]}
      >
        <Select size="large" options={conditionOptions} showSearch={{ optionFilterProp: "label" }} />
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
        label={(
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{siteLabel}</span>
            {signedIn ? (
              <Link href="/entity-create/site" className="text-sm font-medium text-[#008f95] transition hover:text-[#00757a]">
                {siteCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        )}
        rules={[{ required: true, message: siteRequired }]}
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
        label={(
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{itemLabel}</span>
            {signedIn ? (
              <Link href="/entity-create/item" className="text-sm font-medium text-[#008f95] transition hover:text-[#00757a]">
                {itemCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        )}
        rules={[{ required: true, message: itemRequired }]}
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
        label={(
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{eventLabel}</span>
            {signedIn ? (
              <Link href="/entity-create/event" className="text-sm font-medium text-[#008f95] transition hover:text-[#00757a]">
                {eventCreateLinkLabel}
              </Link>
            ) : null}
          </div>
        )}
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
    </>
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
    <>
      <div className="md:col-span-2">
        <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">{sectionTitle}</h2>
      </div>

      <div className="grid gap-4 md:col-span-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
        <div>
          <div aria-hidden="true" className="mb-2 select-none text-sm leading-6 text-transparent">
            {startLabel}
          </div>
          <Form.Item name="timed" valuePropName="checked" className="mb-0">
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
    </>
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
  descriptionPreview,
  imagesLabel,
  uploadHint,
  uploadButton,
  uploadTypeError,
  uploadSizeError,
  mediaFiles,
  onMediaChange,
}: NewsExtrasSectionProps) {
  return (
    <>
      <div className="md:col-span-2">
        <h2 className="mb-3 mt-1 text-base font-semibold text-slate-900">{sectionTitle}</h2>
      </div>

      <div className="grid gap-4 md:col-span-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,1.4fr)] md:items-start">
        <div>
          <div aria-hidden="true" className="mb-2 select-none text-sm leading-6 text-transparent">
            {incentiveAmountLabel}
          </div>
          <Form.Item name="YMMV" valuePropName="checked" className="mb-0">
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
        <MarkdownEditorPreview
          preview={descriptionPreview}
          previewClassName="p-4"
          editor={(
            <Form.Item
              name="description"
              label={descriptionLabel}
              rules={[{ required: true, message: descriptionRequired }]}
              className="mb-0"
            >
              <EmojiTextArea rows={6} placeholder={descriptionPlaceholder} />
            </Form.Item>
          )}
        />
      </div>

      <div className="md:col-span-2">
        <EntityImageAssociationField
          label={imagesLabel}
          hint={uploadHint}
          fileList={mediaFiles}
          onChange={onMediaChange}
          uploadButtonLabel={uploadButton}
          invalidUrlMessage="Enter a valid news image URL."
          uploadTypeError={uploadTypeError}
          uploadSizeError={uploadSizeError}
          externalUrlPlaceholder="https://cdn.example.com/news-image.jpg"
        />
      </div>
    </>
  );
}
