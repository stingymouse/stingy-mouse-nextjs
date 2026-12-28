export type RequestFormValues = {
  type: string;
  title?: string;
  description: string;
  brand?: string;
};

export type BrandOptionRecord = Record<string, unknown>;

export type LookupOption = {
  value: string;
  label: string;
};

export function resolveLookupOption(record: BrandOptionRecord): LookupOption | null {
  const value = typeof record.pkey === "string" && record.pkey.trim() ? record.pkey.trim() : null;
  if (!value) {
    return null;
  }

  const label =
    (typeof record.name === "string" && record.name.trim() ? record.name.trim() : null) ??
    value;

  return { value, label };
}

export function mergeSelectedLookupOption(
  selectedValue: string | undefined,
  current: LookupOption[],
  incoming: LookupOption[],
) {
  if (!selectedValue) {
    return incoming;
  }

  const selectedOption =
    incoming.find((option) => option.value === selectedValue) ??
    current.find((option) => option.value === selectedValue);

  return selectedOption
    ? [selectedOption, ...incoming.filter((option) => option.value !== selectedOption.value)]
    : incoming;
}

export function buildCurrentPageLink(label: string, currentHref?: string | null) {
  if (currentHref) {
    return `[${label}](${currentHref})`;
  }

  if (typeof window === "undefined") {
    return label;
  }

  return `[${label}](${window.location.href})`;
}

export function buildRequestSubmissionPayload(params: {
  values: RequestFormValues;
  brandOptions: LookupOption[];
  brandLinkedPrefix: string;
  currentHref?: string | null;
  requestPageLabel?: string;
}) {
  const {
    values,
    brandOptions,
    brandLinkedPrefix,
    currentHref,
    requestPageLabel = "Request page",
  } = params;
  const selectedBrand =
    values.brand
      ? brandOptions.find((option) => option.value === values.brand) ?? null
      : null;
  const description =
    values.type === "family" && selectedBrand
      ? [
          `${brandLinkedPrefix}${selectedBrand.label} (${selectedBrand.value})`,
          `Page: ${buildCurrentPageLink(selectedBrand.label, currentHref)}`,
          "",
          values.description,
        ].join("\n")
      : [
          `Page: ${buildCurrentPageLink(requestPageLabel, currentHref)}`,
          "",
          values.description,
        ].join("\n");

  const customTitle = typeof values.title === "string" ? values.title.trim() : "";

  return {
    type: values.type,
    title:
      customTitle ||
      (values.type === "family" && selectedBrand
        ? `Request to change: ${selectedBrand.label}`
        : `Request: ${values.type}`),
    description,
  };
}
