"use client";

import Link from "next/link";
import {
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Tooltip,
  TreeSelect,
  type UploadFile,
} from "antd";
import {
  MinusCircleOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons";

import { EmojiTextArea } from "@/components/page/shared/emoji-text-area";
import { EntityImageAssociationField } from "@/components/page/shared/entity-image-association-field";
import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { SaveEditorSection } from "@/components/page/shared/save-editor-chrome";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { isHttpUrl } from "@/lib/entity-image-files";

type LookupOption = {
  value: string;
  label: string;
};

type FamilyTreeNode = {
  title: string;
  value: string;
  key: string;
  children?: FamilyTreeNode[];
};

type ResourceFieldLabels = {
  resourceTitleLabel: string;
  resourceTitlePlaceholder: string;
  resourceLinkLabel: string;
  resourceLinkPlaceholder: string;
};

type ResourceValidationMessages = {
  resourceTitleRequired: string;
  resourceLinkRequired: string;
  resourceLinkInvalid: string;
};

type ItemBasicsSectionProps = {
  nameLabel: string;
  namePlaceholder: string;
  nameRequired: string;
  yearLabel: string;
  yearPlaceholder: string;
  yearRequired: string;
  yearInvalid: string;
  ratingLabel: string;
  ratingRequired: string;
  scrapingLabel: string;
  scrapingTooltip: string;
  modelLabel: string;
  modelPlaceholder: string;
  modelRequired: string;
  barcodeTypeLabel: string;
  barcodeTypePlaceholder: string;
  barcodeLabel: string;
  barcodePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  descriptionRequired: string;
  currentRating: number | undefined;
  formDisabled: boolean;
  isEditing: boolean;
  barcodeTypes: readonly string[];
  onRatingChange: (value: number) => void;
  sectionTitle: string;
};

type ItemAssociationsSectionProps = {
  sectionTitle: string;
  brandLabel: string;
  brandPlaceholder: string;
  brandRequired: string;
  requestBrandLabel: string;
  familyLabel: string;
  familyPlaceholder: string;
  familyRequired: string;
  requestFamilyLabel: string;
  searchingLabel: string;
  typeMoreToSearchLabel: string;
  brandOptions: LookupOption[];
  brandSearchLoading: boolean;
  familyTree: FamilyTreeNode[];
  onBrandSearch: (keyword: string) => void;
  onBrandSelect: (value: string) => void;
  onBrandClear: () => void;
};

type ItemMediaSectionProps = {
  sectionTitle: string;
  mediaLabel: string;
  mediaHint: string;
  uploadButtonLabel: string;
  uploadTypeError: string;
  uploadSizeError: string;
  mediaFiles: UploadFile[];
  onMediaChange: (files: UploadFile[]) => void;
};

type ItemResourcesSectionProps = {
  sectionTitle: string;
  labels: ResourceFieldLabels;
  validation: ResourceValidationMessages;
  addResourceLabel: string;
};

export function ItemBasicsSection({
  nameLabel,
  namePlaceholder,
  nameRequired,
  yearLabel,
  yearPlaceholder,
  yearRequired,
  yearInvalid,
  ratingLabel,
  ratingRequired,
  scrapingLabel,
  scrapingTooltip,
  modelLabel,
  modelPlaceholder,
  modelRequired,
  barcodeTypeLabel,
  barcodeTypePlaceholder,
  barcodeLabel,
  barcodePlaceholder,
  descriptionLabel,
  descriptionPlaceholder,
  descriptionRequired,
  currentRating,
  formDisabled,
  isEditing,
  barcodeTypes,
  onRatingChange,
  sectionTitle,
}: ItemBasicsSectionProps) {
  return (
    <SaveEditorSection step="01" title={sectionTitle}>
      <Form.Item
        name="name"
        label={nameLabel}
        className="md:col-span-2"
        rules={[{ required: true, message: nameRequired }]}
      >
        <Input size="large" placeholder={namePlaceholder} />
      </Form.Item>

      <div className="grid gap-3 md:col-span-2 md:grid-cols-3 md:items-start">
        <Form.Item
          name="year"
          label={yearLabel}
          rules={[
            { required: true, message: yearRequired },
            { type: "number", message: yearInvalid },
          ]}
        >
          <InputNumber size="large" className="w-full" placeholder={yearPlaceholder} />
        </Form.Item>

        <Form.Item
          name="rating"
          label={ratingLabel}
          rules={[{ required: true, message: ratingRequired }]}
        >
          <MouseRatingInput
            value={currentRating ?? 3}
            onChange={onRatingChange}
            disabled={isEditing || formDisabled}
          />
        </Form.Item>

        <Form.Item
          label={
            <span className="inline-flex items-center gap-2">
              <span>{scrapingLabel}</span>
              <Tooltip title={scrapingTooltip}>
                <QuestionCircleOutlined className="text-[var(--sm-text-muted)]" />
              </Tooltip>
            </span>
          }
          className="!mb-0"
        >
          <Form.Item name="scraping" valuePropName="checked" className="!mb-0" noStyle>
            <Switch aria-label={scrapingLabel} />
          </Form.Item>
        </Form.Item>
      </div>

      <div className="grid gap-3 md:col-span-2 md:grid-cols-3">
        <Form.Item
          name="model"
          label={modelLabel}
          rules={[{ required: true, message: modelRequired }]}
        >
          <Input size="large" placeholder={modelPlaceholder} />
        </Form.Item>

        <Form.Item name="barcode_type" label={barcodeTypeLabel}>
          <Select
            size="large"
            allowClear
            placeholder={barcodeTypePlaceholder}
            options={barcodeTypes.map((type) => ({ value: type, label: type }))}
          />
        </Form.Item>

        <Form.Item name="barcode" label={barcodeLabel}>
          <Input size="large" placeholder={barcodePlaceholder} />
        </Form.Item>
      </div>

      <div className="md:col-span-2">
        <Form.Item
          name="description"
          label={descriptionLabel}
          rules={[{ required: true, message: descriptionRequired }]}
          className="!mb-0"
        >
          <EmojiTextArea rows={10} placeholder={descriptionPlaceholder} />
        </Form.Item>
      </div>
    </SaveEditorSection>
  );
}

export function ItemAssociationsSection({
  sectionTitle,
  brandLabel,
  brandPlaceholder,
  brandRequired,
  requestBrandLabel,
  familyLabel,
  familyPlaceholder,
  familyRequired,
  requestFamilyLabel,
  searchingLabel,
  typeMoreToSearchLabel,
  brandOptions,
  brandSearchLoading,
  familyTree,
  onBrandSearch,
  onBrandSelect,
  onBrandClear,
}: ItemAssociationsSectionProps) {
  return (
    <SaveEditorSection step="02" title={sectionTitle}>
      <Form.Item
        name="brand"
        label={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{brandLabel}</span>
            <Link
              href="/request/brand"
              className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
            >
              {requestBrandLabel}
            </Link>
          </div>
        }
        rules={[{ required: true, message: brandRequired }]}
        className="!mb-0"
      >
        <Select
          showSearch={{ filterOption: false, onSearch: onBrandSearch }}
          allowClear
          size="large"
          options={brandOptions}
          placeholder={brandPlaceholder}
          notFoundContent={brandSearchLoading ? searchingLabel : typeMoreToSearchLabel}
          onSelect={(value) => onBrandSelect(String(value))}
          onClear={onBrandClear}
        />
      </Form.Item>

      <Form.Item
        name="family"
        label={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span>{familyLabel}</span>
            <Link
              href="/request/family"
              className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
            >
              {requestFamilyLabel}
            </Link>
          </div>
        }
        rules={[{ required: true, message: familyRequired }]}
        className="!mb-0"
      >
        <TreeSelect
          allowClear
          showSearch={{ treeNodeFilterProp: "title" }}
          size="large"
          treeDefaultExpandAll
          placeholder={familyPlaceholder}
          treeData={familyTree}
        />
      </Form.Item>
    </SaveEditorSection>
  );
}

export function ItemMediaSection({
  sectionTitle,
  mediaLabel,
  mediaHint,
  uploadButtonLabel,
  uploadTypeError,
  uploadSizeError,
  mediaFiles,
  onMediaChange,
}: ItemMediaSectionProps) {
  const locale = useLocaleOrDefault();
  const itemSaveCopy = getAppMessages(locale).itemSave;

  return (
    <SaveEditorSection step="03" title={sectionTitle} gridClassName="grid gap-4">
      <EntityImageAssociationField
        label={mediaLabel}
        hint={mediaHint}
        fileList={mediaFiles}
        onChange={onMediaChange}
        uploadButtonLabel={uploadButtonLabel}
        invalidUrlMessage={itemSaveCopy.invalidImageUrl}
        uploadTypeError={uploadTypeError}
        uploadSizeError={uploadSizeError}
        externalUrlPlaceholder="https://cdn.example.com/item-photo.jpg"
      />
    </SaveEditorSection>
  );
}

export function ItemResourcesSection({
  sectionTitle,
  labels,
  validation,
  addResourceLabel,
}: ItemResourcesSectionProps) {
  const locale = useLocaleOrDefault();
  const itemSaveCopy = getAppMessages(locale).itemSave;

  return (
    <SaveEditorSection step="04" title={sectionTitle} gridClassName="grid gap-4">
      <Form.List name="resources">
        {(fields, { add, remove }) => (
          <div className="space-y-3">
            {fields.map(({ key, name, ...restField }) => (
              <div
                key={key}
                className="grid gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto]"
              >
                <Form.Item
                  {...restField}
                  name={[name, "title"]}
                  label={labels.resourceTitleLabel}
                  rules={[{ required: true, message: validation.resourceTitleRequired }]}
                  className="!mb-0"
                >
                  <Input placeholder={labels.resourceTitlePlaceholder} />
                </Form.Item>
                <Form.Item
                  {...restField}
                  name={[name, "link"]}
                  label={labels.resourceLinkLabel}
                  rules={[
                    { required: true, message: validation.resourceLinkRequired },
                    {
                      validator: (_, value: string | undefined) =>
                        !value || isHttpUrl(value)
                          ? Promise.resolve()
                          : Promise.reject(new Error(validation.resourceLinkInvalid)),
                    },
                  ]}
                  className="!mb-0"
                >
                  <Input placeholder={labels.resourceLinkPlaceholder} />
                </Form.Item>
                <Button
                  danger
                  type="text"
                  icon={<MinusCircleOutlined />}
                  aria-label={itemSaveCopy.removeResourceAria}
                  className="mt-0 self-center md:mt-7"
                  onClick={() => remove(name)}
                />
              </div>
            ))}

            <Button
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() => add({ title: "", link: "" })}
            >
              {addResourceLabel}
            </Button>
          </div>
        )}
      </Form.List>
    </SaveEditorSection>
  );
}
