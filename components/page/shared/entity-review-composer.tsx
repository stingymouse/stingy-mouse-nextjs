"use client";

import { Button, Input, Select } from "antd";

import { MouseRatingInput } from "@/components/page/shared/mouse-rating-input";
import { entityDetailEn } from "@/i18n/en/entity-detail";

type ExperienceOption = {
  pkey?: string;
  name?: string | null;
};

type EntityReviewComposerProps = {
  title: string;
  description: string;
  rating: number;
  onRatingChange: (value: number) => void;
  selectedExperienceNames: string[];
  onExperienceChange: (values: string[]) => void;
  experienceOptions: ExperienceOption[];
  textValue: string;
  onTextChange: (value: string) => void;
  textPlaceholder: string;
  helperText: string;
  ratingLabel?: string;
  experienceLabel?: string;
  submitting?: boolean;
  onSubmit: () => void;
  submitLabel?: string;
};

export function EntityReviewComposer({
  title,
  description,
  rating,
  onRatingChange,
  selectedExperienceNames,
  onExperienceChange,
  experienceOptions,
  textValue,
  onTextChange,
  textPlaceholder,
  helperText,
  ratingLabel = entityDetailEn.reviewComposer.ratingLabel,
  experienceLabel = entityDetailEn.reviewComposer.experienceLabel,
  submitting = false,
  onSubmit,
  submitLabel = entityDetailEn.reviewComposer.submitLabel,
}: EntityReviewComposerProps) {
  return (
    <div
      data-component="EntityReviewComposer"
      className="border border-[#d8f2f2] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-4"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
        {title}
      </p>
      <p className="mt-2 text-sm leading-6 text-[#40686f]">{description}</p>
      <div className="mt-4 mb-4 grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
            {ratingLabel}
          </p>
          <MouseRatingInput value={rating} onChange={onRatingChange} />
        </div>
        <div className="min-w-0 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66979d]">
            {experienceLabel}
          </p>
          <Select
            mode="tags"
            value={selectedExperienceNames}
            onChange={onExperienceChange}
            placeholder={entityDetailEn.reviewComposer.experiencePlaceholder}
            className="w-full"
            options={experienceOptions
              .filter(
                (entry): entry is ExperienceOption & { name: string } =>
                  typeof entry.name === "string" && entry.name.trim().length > 0,
              )
              .map((entry) => ({
                value: entry.name.trim(),
                label: entry.name.trim(),
              }))}
            tokenSeparators={[","]}
          />
        </div>
      </div>
      <Input.TextArea
        rows={5}
        value={textValue}
        onChange={(event) => onTextChange(event.target.value)}
        placeholder={textPlaceholder}
        className="mt-4 [&_.ant-input]:!rounded-none [&_.ant-input]:!border-[#d0f0f0] [&_.ant-input]:!bg-white"
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#609197]">{helperText}</p>
        <Button
          type="primary"
          loading={submitting}
          onClick={onSubmit}
          className="!border-[#00b3b3] !bg-[#00b3b3] hover:!border-[#008f95] hover:!bg-[#008f95]"
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
