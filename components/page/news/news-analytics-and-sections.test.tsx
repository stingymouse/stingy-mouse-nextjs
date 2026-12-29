import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  pushMock,
  capturedCharts,
  capturedFormRules,
  capturedFormValues,
  capturedSelectProps,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  capturedFormValues: new Map<string, unknown>(),
  capturedCharts: [] as Array<{
    option: Record<string, unknown> | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
  }>,
  capturedFormRules: new Map<
    string,
    Array<{
      required?: boolean;
      message?: string;
      validator?: (_rule: unknown, value: string | undefined) => Promise<void>;
    }>
  >(),
  capturedSelectProps: new Map<
    string,
    {
      notFoundContent?: React.ReactNode;
      onSearch?: (val: string) => void;
      loading?: boolean;
    }
  >(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src, className }: { alt?: string; src?: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    scroll: _scroll,
    replace: _replace,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    scroll?: boolean;
    replace?: boolean;
  }) => {
    void _scroll;
    void _replace;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({
    locale: "en",
    setLocale: vi.fn(),
  }),
  useLocaleOrDefault: () => "en",
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
    onPointClick,
  }: {
    option: Record<string, unknown> | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
  }) => {
    capturedCharts.push({ option, emptyMessage, onPointClick });
    return (
      <div data-testid="modern-chart-surface">
        {option ? "chart-rendered" : emptyMessage}
      </div>
    );
  },
}));

vi.mock("@/components/page/shared/entity-image-association-field", () => ({
  EntityImageAssociationField: ({
    label,
    uploadButtonLabel,
  }: {
    label: string;
    uploadButtonLabel: string;
  }) => (
    <div data-testid="entity-image-association-field">
      <span>{label}</span>
      <span>{uploadButtonLabel}</span>
    </div>
  ),
}));

vi.mock("@/components/page/shared/mouse-rating-input", () => ({
  MouseRatingInput: ({
    value,
    onChange,
  }: {
    value: number;
    onChange: (next: number) => void;
  }) => (
    <button
      type="button"
      data-testid="mouse-rating-input"
      onClick={() => onChange(5)}
    >
      Rating: {value}
    </button>
  ),
}));

vi.mock("antd", () => {
  const FormItem = ({
    name,
    label,
    rules,
    children,
  }: {
    name?: string;
    label?: React.ReactNode;
    rules?: Array<{
      required?: boolean;
      message?: string;
      validator?: (_rule: unknown, value: string | undefined) => Promise<void>;
    }>;
    children?:
      | React.ReactNode
      | ((args: { getFieldValue: (key: string) => unknown }) => React.ReactNode);
  }) => {
    if (name && rules) {
      capturedFormRules.set(name, rules);
    }
    const resolvedChildren =
      typeof children === "function"
        ? children({
            getFieldValue: (key: string) => capturedFormValues.get(key),
          })
        : children;
    return (
      <div data-form-item={name ?? ""}>
        {label ? <div data-form-label={name ?? ""}>{label}</div> : null}
        {resolvedChildren}
      </div>
    );
  };

  const TextArea = ({
    placeholder,
    rows,
  }: {
    placeholder?: string;
    rows?: number;
  }) => <textarea placeholder={placeholder} rows={rows} />;

  const InputMock = Object.assign(
    ({
      placeholder,
      disabled,
      type,
      prefix,
    }: {
      placeholder?: string;
      disabled?: boolean;
      type?: string;
      prefix?: string;
    }) => (
      <input
        type={type ?? "text"}
        placeholder={placeholder}
        disabled={disabled}
        data-prefix={prefix}
      />
    ),
    { TextArea },
  );

  return {
    Checkbox: ({
      checked,
      onChange,
      children,
    }: {
      checked?: boolean;
      onChange?: (event: { target: { checked: boolean } }) => void;
      children?: React.ReactNode;
    }) => (
      <label>
        <input
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
        />
        {children}
      </label>
    ),
    Tooltip: ({
      title,
      children,
    }: {
      title?: React.ReactNode;
      children?: React.ReactNode;
    }) => (
      <div data-testid="antd-tooltip">
        <div data-testid="antd-tooltip-title">{title}</div>
        {children}
      </div>
    ),
    Form: { Item: FormItem },
    Input: InputMock,
    Select: ({
      placeholder,
      notFoundContent,
      showSearch,
      loading,
      options,
    }: {
      placeholder?: string;
      notFoundContent?: React.ReactNode;
      showSearch?: { onSearch?: (value: string) => void };
      loading?: boolean;
      options?: Array<{ value: string; label: string }>;
    }) => {
      if (placeholder) {
        capturedSelectProps.set(placeholder, { notFoundContent, onSearch: showSearch?.onSearch, loading });
      }
      return (
        <div data-select-placeholder={placeholder ?? ""} data-loading={String(Boolean(loading))}>
          <span>{notFoundContent}</span>
          <span>{(options ?? []).map((opt) => opt.label).join(",")}</span>
        </div>
      );
    },
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: { uid: "u1" },
    profile: { pkey: "u1", Permission: { type: "member" } },
  }),
}));

import { NewsAnalyticsSection } from "./news-analytics-section";
import {
  NewsAssociationsSection,
  NewsBasicsSection,
  NewsExtrasSection,
  NewsTimingSection,
} from "./news-save-sections";

describe("NewsAnalyticsSection", () => {
  beforeEach(() => {
    pushMock.mockReset();
    capturedCharts.length = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders empty states and fallback titles when entity and analytics are empty", () => {
    render(
      <NewsAnalyticsSection
        entity={null}
        analytics={{
          itemStats: null,
          siteStats: null,
          pricingRecords: [],
        }}
      />,
    );

    expect(screen.getByText(/Pricing analytics are not available/i)).toBeInTheDocument();
    expect(screen.getByText(/Rating comparison is not available/i)).toBeInTheDocument();
    expect(screen.queryByText("Latest price")).not.toBeInTheDocument();
  });

  it.each([
    { itemStats: null, itemRating: 0, itemRatingText: "N/A", heading: "Not enough rating history yet" },
    { itemStats: { objective: { _avg: { rating: 0 } } }, itemRating: 0, itemRatingText: "0 / 5", heading: "Reputation and Leads" },
    { itemStats: { objective: { _avg: { rating: 9 } } }, itemRating: 4.5, itemRatingText: "4.50 / 5", heading: "Reputation and Leads" },
  ])("shows $itemRatingText for the item and keeps zero tracks for unrated entities", ({ itemStats, itemRating, itemRatingText, heading }) => {
    render(
      <NewsAnalyticsSection
        entity={{
          Item: { pkey: "item-1", name: "Sony A7 IV" },
          Site: { pkey: "site-1", name: "B&H Photo" },
        }}
        analytics={{ itemStats, siteStats: null, pricingRecords: [] }}
      />,
    );

    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    const itemRatingLink = screen.getByRole("link", { name: /Item rating/ });
    expect(itemRatingLink).toHaveAttribute("href", "/item-detail/item-1");
    expect(itemRatingLink).toHaveTextContent(itemRatingText);
    expect(screen.getByRole("link", { name: /Site rating.*N\/A/ })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(capturedCharts[1]?.option).toMatchObject({
      chart: "radial-bar",
      data: expect.arrayContaining([
        { id: "Item rating", data: [expect.objectContaining({ y: itemRating })] },
        { id: "Site rating", data: [expect.objectContaining({ y: 0 })] },
      ]),
    });
  });

  it("builds the pricing and rating comparison charts and handles interactions", () => {
    vi.setSystemTime(new Date(2026, 11, 22, 12));
    render(
      <NewsAnalyticsSection
        entity={{
          pkey: "news-main",
          Item: { pkey: "item-1", name: "Sony A7 IV" },
          Site: { pkey: "site-1", name: "B&H Photo" },
        }}
        analytics={{
          itemStats: {
            objective: { _avg: { rating: 9.0 } },
          },
          siteStats: {
            site_avg_rating: { _avg: { rating: 8.0 } },
          },
          pricingRecords: [
            {
              pkey: "news-p1",
              title: "B&H Deal",
              start_time: "2026-01-01T00:00:00.000Z",
              Site: { name: "B&H Photo" },
              rating: { _avg: { rating: 8 }, _count: 4 },
              price: 2498,
              shipping: 0,
              incentive_amount: 200,
            },
            {
              pkey: "news-p2",
              start_time: "2026-01-15T00:00:00.000Z",
              Site: { name: "B&H Photo" },
              price: 2398,
              shipping: 15,
            },
            {
              pkey: "news-p3",
              title: "Adorama Drop",
              start_time: "2026-01-25T00:00:00.000Z",
              Site: { name: "Adorama" },
              price: 2350,
              shipping: 10,
              incentive_amount: 15,
            },
            { pkey: "unpriced-deal", created_at: "2026-01-26T00:00:00.000Z", price: null },
            { pkey: "archived-deal", created_at: "2026-01-27T00:00:00.000Z", price: 100, archived: true },
            { pkey: "future-deal", start_time: "2027-01-01T00:00:00.000Z", price: 100 },
          ],
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Sony A7 IV" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(screen.getByText("Through today (Dec 22, 2026)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lowest recorded.*\$2,298.*B&H Photo.*Jan 1, 2026/ })).toHaveAttribute(
      "href",
      "/news-detail/news-p1",
    );
    expect(screen.getByRole("link", { name: /Latest price.*\$2,345.*Adorama.*Jan 25, 2026/ })).toHaveAttribute(
      "href",
      "/news-detail/news-p3",
    );

    expect(screen.queryByTestId("antd-tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Item rating.*4\.50 \/ 5/ })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(screen.getByRole("link", { name: /Site rating.*4\.00 \/ 5/ })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );

    expect(capturedCharts).toHaveLength(2);

    // 1. Pricing option (first chart in DOM)
    const pricingOption = capturedCharts[0]?.option as {
      chart: string;
      markers?: Array<{ id: string; value: number }>;
      data: Array<{ id: string; symbol?: string; data: Array<{ x: number; y: number }> }>;
    };
    expect(pricingOption.chart).toBe("scatter");
    expect(pricingOption.data.map((s) => s.id)).toContain("B&H Photo");
    expect(pricingOption.data.map((s) => s.id)).toContain("Adorama");
    const predictionSeries = pricingOption.data.find((s) => s.id === "Price Prediction");
    expect(predictionSeries).toMatchObject({ symbol: "diamond" });
    expect(pricingOption.markers?.map((m) => m.id)).toContain("average");

    const recordedPoint = pricingOption.data.find((s) => s.id === "B&H Photo")?.data[0];
    capturedCharts[0]?.onPointClick?.({ target: "scatterPoint", data: { datum: recordedPoint } });
    expect(pushMock).toHaveBeenCalledWith("/news-detail/news-p1");
    capturedCharts[0]?.onPointClick?.({ target: "scatterPoint", data: { datum: predictionSeries?.data[0] } });
    capturedCharts[0]?.onPointClick?.({ target: "scatterPoint", data: { datum: { entity: {} } } });
    expect(pushMock).toHaveBeenCalledTimes(1);

    // 2. Rating comparison on a shared five-star scale.
    const comparisonOption = capturedCharts[1]?.option as {
      chart: string;
      maxValue: number;
      data: Array<{ id: string; data: Array<{ y: number }> }>;
    };
    expect(comparisonOption).toMatchObject({
      chart: "radial-bar",
      minValue: 0,
      maxValue: 5,
      startAngle: 0,
      endAngle: 270,
    });
    expect(comparisonOption.data.map(({ id, data }) => [id, data[0]?.y])).toEqual([
      ["Item rating", 4.5],
      ["Site rating", 4],
    ]);

    // Toggle average and prediction checkboxes off
    capturedCharts.length = 0;
    fireEvent.click(screen.getByLabelText(/Show average/i));
    const afterAvgOff = capturedCharts[0]?.option as { markers?: Array<{ id: string }> };
    expect((afterAvgOff.markers ?? []).map((m) => m.id)).not.toContain("average");

    capturedCharts.length = 0;
    fireEvent.click(screen.getByLabelText(/Show price prediction/i));
    const afterPredOff = capturedCharts[0]?.option as {
      data: Array<{ id: string }>;
    };
    expect(afterPredOff.data.map((s) => s.id)).not.toContain("Price Prediction");
  });
});

describe("news-save-sections", () => {
  beforeEach(() => {
    capturedFormRules.clear();
    capturedFormValues.clear();
    capturedSelectProps.clear();
  });

  it("renders NewsBasicsSection in create and edit modes and validates link URLs", async () => {
    const onRatingChange = vi.fn();
    const baseProps = {
      titleLabel: "Deal Title",
      titlePlaceholder: "Enter deal title",
      titleRequired: "Title is required",
      ratingLabel: "Rating",
      ratingRequired: "Rating is required",
      linkLabel: "Deal URL",
      linkPlaceholder: "https://example.com",
      linkRequired: "URL is required",
      linkInvalid: "Invalid URL",
      priceLabel: "Price",
      priceRequired: "Price is required",
      shippingLabel: "Shipping",
      shippingRequired: "Shipping is required",
      formalPriceLabel: "Regular Price",
      formalShippingLabel: "Regular Shipping",
      bulkDealLabel: "Bulk deal (price per unit)",
      bulkQuantityLabel: "Minimum quantity",
      bulkQuantityRequired: "Quantity is required",
      currentRating: undefined,
      onRatingChange,
      sectionTitle: "Basics",
    };

    const { rerender } = render(<NewsBasicsSection {...baseProps} isEditing={false} />);

    expect(screen.getByText("Basics")).toBeInTheDocument();
    expect(screen.getByTestId("mouse-rating-input")).toHaveTextContent("Rating: 4");
    fireEvent.click(screen.getByTestId("mouse-rating-input"));
    expect(onRatingChange).toHaveBeenCalledWith(5);

    const linkValidator = capturedFormRules.get("link")?.[1]?.validator;
    expect(linkValidator).toBeDefined();
    await expect(linkValidator?.({}, undefined)).resolves.toBeUndefined();
    await expect(linkValidator?.({}, "https://example.com/deal")).resolves.toBeUndefined();
    await expect(linkValidator?.({}, "not-a-url")).rejects.toThrow("Invalid URL");

    rerender(<NewsBasicsSection {...baseProps} isEditing currentRating={3} />);
    expect(screen.queryByTestId("mouse-rating-input")).not.toBeInTheDocument();

    const onDiscussionChange = vi.fn();
    rerender(
      <NewsBasicsSection
        {...baseProps}
        isEditing={false}
        isDiscussion
        discussionLabel="Post as a discussion"
        discussionHint="Optional associations"
        onDiscussionChange={onDiscussionChange}
      />,
    );
    expect(screen.getByText("Post as a discussion")).toBeInTheDocument();
    expect(screen.getByText("Optional associations")).toBeInTheDocument();
    expect(screen.queryByTestId("mouse-rating-input")).not.toBeInTheDocument();
    expect(capturedFormRules.get("link")?.some((rule) => rule.required)).toBe(false);
    expect(capturedFormRules.get("price")?.some((rule) => rule.required)).toBe(false);
    expect(capturedFormRules.get("shipping")?.some((rule) => rule.required)).toBe(false);
    fireEvent.click(screen.getByRole("checkbox", { name: "Post as a discussion" }));
    expect(onDiscussionChange).toHaveBeenCalled();
  });

  it("shows the bulk quantity field only when the bulk deal checkbox is on", () => {
    const onRatingChange = vi.fn();
    const bulkProps = {
      titleLabel: "Deal Title",
      titlePlaceholder: "Enter deal title",
      titleRequired: "Title is required",
      ratingLabel: "Rating",
      ratingRequired: "Rating is required",
      linkLabel: "Deal URL",
      linkPlaceholder: "https://example.com",
      linkRequired: "URL is required",
      linkInvalid: "Invalid URL",
      priceLabel: "Price",
      priceRequired: "Price is required",
      shippingLabel: "Shipping",
      shippingRequired: "Shipping is required",
      formalPriceLabel: "Regular Price",
      formalShippingLabel: "Regular Shipping",
      bulkDealLabel: "Bulk deal (price per unit)",
      bulkQuantityLabel: "Minimum quantity",
      bulkQuantityRequired: "Quantity is required",
      currentRating: undefined,
      onRatingChange,
      sectionTitle: "Basics",
    };

    capturedFormValues.set("bulk_deal", false);
    const { rerender } = render(
      <NewsBasicsSection {...bulkProps} isEditing={false} />,
    );

    expect(
      screen.getByText("Bulk deal (price per unit)"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Minimum quantity")).not.toBeInTheDocument();

    capturedFormValues.set("bulk_deal", true);
    rerender(<NewsBasicsSection {...bulkProps} isEditing={false} />);

    expect(screen.getByText("Minimum quantity")).toBeInTheDocument();
    const quantityRules = capturedFormRules.get("bulk_quantity");
    expect(quantityRules?.[0]?.required).toBe(true);
    expect(quantityRules?.[0]?.message).toBe("Quantity is required");
  });

  it("renders NewsAssociationsSection with links, loading states, and search callbacks", () => {
    const onSiteSearch = vi.fn();
    const onItemSearch = vi.fn();
    const onEventSearch = vi.fn();

    const baseProps = {
      sectionTitle: "Associations",
      conditionLabel: "Condition",
      conditionRequired: "Condition required",
      conditionOptions: [{ value: "1", label: "New" }],
      buyingConditionLabel: "Buying Condition",
      buyingConditionPlaceholder: "Select conditions",
      userTypeOptions: [{ value: "member", label: "Member" }],
      siteLabel: "Site",
      siteCreateLinkLabel: "Create site",
      siteRequired: "Site required",
      sitePlaceholder: "Search site",
      itemLabel: "Item",
      itemCreateLinkLabel: "Create item",
      itemRequired: "Item required",
      itemPlaceholder: "Search item",
      eventLabel: "Event",
      eventCreateLinkLabel: "Create event",
      eventPlaceholder: "Search event",
      siteOptions: [{ value: "s1", label: "Amazon" }],
      itemOptions: [{ value: "i1", label: "Kindle" }],
      eventOptions: [{ value: "e1", label: "Prime Day" }],
      searchingLabel: "Searching...",
      typeMoreToSearchLabel: "Type more...",
      onSiteSearch,
      onItemSearch,
      onEventSearch,
    };

    const { rerender } = render(
      <NewsAssociationsSection
        {...baseProps}
        siteSearchLoading={false}
        itemSearchLoading={false}
        eventSearchLoading={false}
      />,
    );

    expect(screen.getByRole("link", { name: "Create site" })).toHaveAttribute(
      "href",
      "/entity-create/site",
    );
    expect(screen.getByRole("link", { name: "Create item" })).toHaveAttribute(
      "href",
      "/entity-create/item",
    );
    expect(screen.getByRole("link", { name: "Create event" })).toHaveAttribute(
      "href",
      "/entity-create/event",
    );
    expect(capturedSelectProps.get("Search site")?.notFoundContent).toBe("Type more...");
    capturedSelectProps.get("Search site")?.onSearch?.("ama");
    capturedSelectProps.get("Search item")?.onSearch?.("kin");
    capturedSelectProps.get("Search event")?.onSearch?.("pri");
    expect(onSiteSearch).toHaveBeenCalledWith("ama");
    expect(onItemSearch).toHaveBeenCalledWith("kin");
    expect(onEventSearch).toHaveBeenCalledWith("pri");

    rerender(
      <NewsAssociationsSection
        {...baseProps}
        isDiscussion
        siteSearchLoading={false}
        itemSearchLoading={false}
        eventSearchLoading={false}
      />,
    );
    expect(capturedFormRules.get("condition")).toEqual([]);
    expect(capturedFormRules.get("site")).toEqual([]);
    expect(capturedFormRules.get("item")).toEqual([]);

    rerender(
      <NewsAssociationsSection
        {...baseProps}
        siteSearchLoading
        itemSearchLoading
        eventSearchLoading
      />,
    );
    expect(capturedSelectProps.get("Search site")?.notFoundContent).toBe("Searching...");
    expect(capturedSelectProps.get("Search item")?.notFoundContent).toBe("Searching...");
    expect(capturedSelectProps.get("Search event")?.notFoundContent).toBe("Searching...");
  });

  it("renders NewsTimingSection and validates start_time and end_time when untimed and timed", async () => {
    const getStartValue = vi.fn<() => string | undefined>(() => "2026-02-10T10:00");
    const baseProps = {
      sectionTitle: "Timing",
      startLabel: "Start Time",
      timedLabel: "Timed Deal",
      endLabel: "End Time",
      startRequired: "Start required",
      endRequired: "End required",
      endAfterStart: "End must be after start",
      getStartValue,
    };

    const { rerender } = render(<NewsTimingSection {...baseProps} timed={false} />);

    let startValidator = capturedFormRules.get("start_time")?.[0]?.validator;
    let endValidator = capturedFormRules.get("end_time")?.[0]?.validator;
    await expect(startValidator?.({}, undefined)).resolves.toBeUndefined();
    await expect(endValidator?.({}, undefined)).resolves.toBeUndefined();

    rerender(<NewsTimingSection {...baseProps} timed />);

    startValidator = capturedFormRules.get("start_time")?.[0]?.validator;
    endValidator = capturedFormRules.get("end_time")?.[0]?.validator;
    await expect(startValidator?.({}, undefined)).rejects.toThrow("Start required");
    await expect(startValidator?.({}, "2026-02-10T10:00")).resolves.toBeUndefined();

    await expect(endValidator?.({}, undefined)).rejects.toThrow("End required");
    await expect(endValidator?.({}, "2026-02-09T10:00")).rejects.toThrow(
      "End must be after start",
    );
    await expect(endValidator?.({}, "2026-02-11T10:00")).resolves.toBeUndefined();

    getStartValue.mockReturnValue(undefined);
    await expect(endValidator?.({}, "2026-02-11T10:00")).resolves.toBeUndefined();
  });

  it("renders NewsExtrasSection and toggles incentive_info disabled state from incentiveAmount", () => {
    const onMediaChange = vi.fn();
    const baseProps = {
      sectionTitle: "Extras",
      incentiveAmountLabel: "Incentive Amount",
      ymmvLabel: "YMMV",
      incentiveInfoLabel: "Incentive Info",
      incentiveInfoPlaceholder: "Promo code details",
      descriptionLabel: "Description",
      descriptionRequired: "Description required",
      descriptionPlaceholder: "Write markdown",
      imagesLabel: "Images",
      uploadHint: "Upload up to 5 images",
      uploadButton: "Add Image",
      uploadTypeError: "Invalid type",
      uploadSizeError: "Too large",
      mediaFiles: [],
      onMediaChange,
    };

    const { rerender } = render(
      <NewsExtrasSection {...baseProps} incentiveAmount={undefined} />,
    );

    expect(screen.getByPlaceholderText("Promo code details")).toBeDisabled();
    expect(screen.getByPlaceholderText("Write markdown")).toBeInTheDocument();
    expect(screen.queryByTestId("markdown-preview")).not.toBeInTheDocument();
    expect(screen.getByTestId("entity-image-association-field")).toHaveTextContent("Add Image");

    rerender(<NewsExtrasSection {...baseProps} incentiveAmount="15" />);
    expect(screen.getByPlaceholderText("Promo code details")).not.toBeDisabled();
  });
});
