import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ModernChartOption } from "@/components/charts/modern-chart-surface";

const { pushMock, startGlobalLoadingMock, hasBackendOriginMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  startGlobalLoadingMock: vi.fn(),
  hasBackendOriginMock: vi.fn(() => true),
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
  default: ({
    alt,
    src,
    className,
    priority,
  }: {
    alt?: string;
    src?: string;
    className?: string;
    priority?: boolean;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-next-image="true"
      data-priority={String(Boolean(priority))}
      alt={alt ?? ""}
      src={typeof src === "string" ? src : ""}
      className={className}
    />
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

vi.mock("@/lib/global-loading-events", () => ({
  startGlobalLoading: startGlobalLoadingMock,
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({
    locale: "en",
    setLocale: vi.fn(),
  }),
  useLocaleOrDefault: () => "en",
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    hasBackendOrigin: () => hasBackendOriginMock(),
  };
});

vi.mock("antd", () => ({
  Popover: ({
    open,
    onOpenChange,
    content,
    children,
  }: {
    open?: boolean;
    onOpenChange?: (next: boolean) => void;
    content?: React.ReactNode;
    children?: React.ReactNode;
  }) => (
    <div data-testid="antd-popover" data-open={String(Boolean(open))}>
      <div
        data-testid="antd-popover-trigger"
        onClick={() => onOpenChange?.(!open)}
      >
        {children}
      </div>
      {open ? <div data-testid="antd-popover-content">{content}</div> : null}
    </div>
  ),
  Select: ({
    value,
    onChange,
    options,
    "aria-label": ariaLabel,
  }: {
    value?: string;
    onChange?: (val: string) => void;
    options?: Array<{ value: string; label: string }>;
    "aria-label"?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {(options ?? []).map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  Tooltip: ({
    title,
    children,
  }: {
    title?: React.ReactNode;
    children?: React.ReactNode;
  }) => (
    <span data-testid="antd-tooltip" data-tooltip={typeof title === "string" ? title : ""}>
      {children}
    </span>
  ),
}));

import { DetailHeroStats } from "./detail-hero-stats";
import {
  buildTrendOption,
  formatPrice,
  formatRelativeDate,
  readAggregateCount,
  readAverageRating,
  readKeywordArticles,
  readNumber,
  readObject,
  readPublishedState,
  readString,
} from "./entity-detail-format";
import { EntityDetailPage } from "./entity-detail-page";
import { EntityImage } from "./entity-image";
import { EntityImageCarousel } from "./entity-image-carousel";
import { EntityRatingListGrid } from "./entity-rating-list-grid";
import { FilterSortPopover } from "./filter-sort-popover";
import { ListingPage } from "./listing-page";
import { MouseRatingDisplay } from "./mouse-rating-display";

describe("MouseRatingDisplay", () => {
  it("renders full 5-icon mode with default, null, half, and count values", () => {
    const { container, rerender } = render(<MouseRatingDisplay />);
    expect(screen.getByLabelText("0.00 out of 5")).toBeInTheDocument();
    expect(container.querySelectorAll("img").length).toBe(5);
    expect(screen.queryByText(/\(\d+\)/)).not.toBeInTheDocument();

    rerender(<MouseRatingDisplay value={2.5} count={12} className="custom-rating" />);
    expect(screen.getByLabelText("2.50 out of 5")).toBeInTheDocument();
    expect(screen.getByText("(12)")).toBeInTheDocument();
    const srcs = Array.from(container.querySelectorAll("img")).map((img) =>
      img.getAttribute("src"),
    );
    expect(srcs).toEqual([
      "/assets/theme-mouse/score/c1.svg",
      "/assets/theme-mouse/score/c2.svg",
      "/assets/theme-mouse/score/b3.svg",
      "/assets/theme-mouse/score/a4.svg",
      "/assets/theme-mouse/score/a5.svg",
    ]);

    rerender(<MouseRatingDisplay value={null} count={Number.NaN} />);
    expect(screen.getByLabelText("0.00 out of 5")).toBeInTheDocument();

    rerender(<MouseRatingDisplay value={Number.NaN} count={null} />);
    expect(screen.getByLabelText("0.00 out of 5")).toBeInTheDocument();
  });

  it("renders simple mode across all icon thresholds and zero/positive counts", () => {
    const cases: Array<[number, string]> = [
      [0, "/assets/theme-mouse/score/a1.svg"],
      [0.5, "/assets/theme-mouse/score/b1.svg"],
      [1.0, "/assets/theme-mouse/score/c1.svg"],
      [1.5, "/assets/theme-mouse/score/b2.svg"],
      [2.0, "/assets/theme-mouse/score/c2.svg"],
      [2.5, "/assets/theme-mouse/score/b3.svg"],
      [3.0, "/assets/theme-mouse/score/c3.svg"],
      [3.5, "/assets/theme-mouse/score/b4.svg"],
      [4.0, "/assets/theme-mouse/score/c4.svg"],
      [4.5, "/assets/theme-mouse/score/b5.svg"],
      [5.0, "/assets/theme-mouse/score/c5.svg"],
    ];

    const { container, rerender } = render(<MouseRatingDisplay simple value={0} count={0} />);
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "/assets/theme-mouse/score/a1.svg",
    );

    for (const [val, expectedSrc] of cases) {
      rerender(<MouseRatingDisplay simple value={val} count={7} />);
      expect(container.querySelector("img")).toHaveAttribute("src", expectedSrc);
      expect(screen.getByText(`${val.toFixed(2)} (7)`)).toBeInTheDocument();
    }
  });
});

describe("ListingPage", () => {
  beforeEach(() => {
    hasBackendOriginMock.mockReturnValue(true);
    pushMock.mockReset();
  });

  it("renders empty states for both backend-configured and backend-unavailable modes", () => {
    const { rerender } = render(
      <ListingPage kind="item" items={[]} page={1} sort="created_at" totalCount={null} />,
    );
    expect(
      screen.getByText("No items are available for this view yet."),
    ).toBeInTheDocument();
    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();

    hasBackendOriginMock.mockReturnValue(false);
    rerender(
      <ListingPage kind="site" items={[]} page={1} sort="created_at" totalCount={null} />,
    );
    expect(
      screen.getByText("This page is temporarily unavailable right now."),
    ).toBeInTheDocument();
  });

  it("renders site and item cards, summaries, images, placeholders, and pagination", () => {
    const { rerender } = render(
      <ListingPage
        kind="site"
        page={2}
        sort="popular"
        totalCount={90}
        items={[
          {
            pkey: "site-1",
            name: "Amazon",
            description: "Online retailer",
            media: ["https://cdn.example/amazon.png"],
            count: 320,
            created_at: "2026-01-10T00:00:00.000Z",
          },
          {
            pkey: "site-2",
          },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: /Amazon/ })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByAltText("Amazon")).toHaveClass("object-contain");
    expect(screen.getByText("320 interactions")).toBeInTheDocument();
    expect(screen.getByText("StingyMouse")).toBeInTheDocument();
    expect(
      screen.getByText("Explore details and recent activity for this site."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Page 2 of/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();

    rerender(
      <ListingPage
        kind="news"
        page={1}
        sort="created_at"
        totalCount={null}
        items={Array.from({ length: 10 }, (_, idx) => ({
          pkey: `news-${idx}`,
          name: `Deal ${idx}`,
          media: ["/assets/item.png"],
        }))}
      />,
    );

    expect(screen.getByAltText("Deal 0")).toHaveClass("object-cover");
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();
  });
});

describe("EntityRatingListGrid", () => {
  it("renders item (cover) and brand (contain) grids with ratings, likes, and fallback labels", () => {
    const { rerender } = render(
      <EntityRatingListGrid
        kind="item"
        emptyImageLabel="No photo"
        items={[
          {
            pkey: "i-1",
            name: "Camera",
            media: ["https://cdn.example/cam.jpg"],
            rating: { _avg: { rating: 8.6 }, _count: 14 },
            likecount: 120,
          },
          {
            pkey: "i-2",
            name: "Tripod",
            rating: { _avg: { rating: 7 } },
            likecount: "45",
          },
          {
            pkey: "i-3",
            name: "Lens",
            likecount: "invalid",
            social: { likecount: "18" },
          },
          {
            pkey: "i-4",
            name: "Filter",
            social: { likecount: 9 },
          },
          {},
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: /Camera/ })).toHaveAttribute(
      "href",
      "/item-detail/i-1",
    );
    expect(screen.getByAltText("Camera")).toHaveClass("object-cover");
    expect(screen.getByText("4.3 (14)")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("3.5")).toBeInTheDocument();
    expect(screen.getByText("45")).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("Item 5")).toBeInTheDocument();
    expect(screen.getAllByText("N/A")).toHaveLength(3);
    expect(screen.getAllByText("No photo")).toHaveLength(4);

    rerender(
      <EntityRatingListGrid
        kind="brand"
        emptyImageLabel="No logo"
        items={[
          {
            pkey: "b-1",
            name: "Sony",
            media: ["https://cdn.example/sony.png"],
          },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: /Sony/ })).toHaveAttribute(
      "href",
      "/brand-detail/b-1",
    );
    expect(screen.getByAltText("Sony")).toHaveClass("object-contain");
  });
});

describe("EntityDetailPage", () => {
  it("renders fallback state when entity is null", () => {
    render(<EntityDetailPage kind="brand" entityId="brand-1" entity={null} />);

    expect(screen.getByText("Brands detail")).toBeInTheDocument();
    expect(
      screen.getByText("Details for this record are not available right now."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("More details will appear here as soon as they are available."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Record ID:/)).not.toBeInTheDocument();
  });

  it("renders entity image, record ID, and formatted snapshot fields while filtering excluded keys", () => {
    render(
      <EntityDetailPage
        kind="brand"
        entityId="brand-1"
        entity={{
          pkey: "brand-99",
          title: "Prime Day",
          description: "Annual sale event",
          summary: "Hidden summary",
          content: "Hidden content",
          media: ["https://cdn.example/prime.jpg"],
          region: "US",
          blank_field: "   ",
          year: 2026,
          active: true,
          tags: ["deals", 2026, false, { ignored: true }, "extra", "fifth"],
          empty_array: [{ onlyObject: true }],
          nested_obj: { skip: true },
        }}
      />,
    );

    expect(screen.getByAltText("Prime Day")).toHaveAttribute(
      "src",
      "https://cdn.example/prime.jpg",
    );
    expect(screen.getByText("Record ID: brand-99")).toBeInTheDocument();
    expect(screen.getByText("US")).toBeInTheDocument();
    expect(screen.getByText("2026")).toBeInTheDocument();
    expect(screen.getByText("true")).toBeInTheDocument();
    expect(screen.getByText("deals, 2026, false, extra")).toBeInTheDocument();
    expect(screen.getByText("Hidden summary")).toBeInTheDocument();
    expect(screen.queryByText("Hidden content")).not.toBeInTheDocument();
    expect(screen.queryByText("blank field")).not.toBeInTheDocument();
  });
});

describe("FilterSortPopover", () => {
  beforeEach(() => {
    pushMock.mockReset();
    startGlobalLoadingMock.mockReset();
  });

  const sampleOptions = [
    { label: "Newest", href: "/news-list?sort=newest", active: true },
    { label: "Popular", href: "/news-list?sort=popular", active: false },
  ];

  it("opens popover, changes sort route, ignores unchanged selection, and renders extra slot", () => {
    render(
      <FilterSortPopover
        options={sampleOptions}
        buttonLabel="Sort deals"
        groupLabel="Sort by"
        extra={<span>Extra controls</span>}
      />,
    );

    expect(screen.getByTestId("antd-popover")).toHaveAttribute("data-open", "false");
    fireEvent.click(screen.getByTestId("antd-popover-trigger"));
    expect(screen.getByTestId("antd-popover")).toHaveAttribute("data-open", "true");
    expect(screen.getByText("Extra controls")).toBeInTheDocument();

    // Selecting already-active value does nothing
    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "/news-list?sort=newest" },
    });
    expect(pushMock).not.toHaveBeenCalled();

    // Selecting a new option navigates and closes popover
    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "/news-list?sort=popular" },
    });
    expect(startGlobalLoadingMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/news-list?sort=popular", { scroll: false });
    expect(screen.getByTestId("antd-popover")).toHaveAttribute("data-open", "false");
  });

  it("renders inline and inlineRow variants with and without extra or active option", () => {
    const { rerender } = render(
      <FilterSortPopover
        options={[
          { label: "A", href: "/a", active: false },
          { label: "B", href: "/b", active: false },
        ]}
        inline
      />,
    );

    expect(screen.queryByTestId("antd-popover")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Sort")).toHaveValue("/a");

    rerender(
      <FilterSortPopover
        options={sampleOptions}
        inline
        inlineRow
        extra={<span>Row extra</span>}
      />,
    );
    expect(screen.getByText("Row extra")).toBeInTheDocument();

    rerender(<FilterSortPopover options={[]} inline inlineRow />);
    expect((screen.getByLabelText("Sort") as HTMLSelectElement).value).toBe("");
  });
});

describe("EntityImage", () => {
  it("optimizes local paths via next/image and renders plain img for external URLs", () => {
    const { rerender } = render(
      <EntityImage src="/assets/local.png" alt="Local" width={200} height={100} />,
    );
    expect(screen.getByAltText("Local")).toHaveAttribute("data-next-image", "true");

    rerender(
      <EntityImage
        src="https://external.example.com/photo.jpg"
        alt="External Lazy"
        width={200}
        height={100}
      />,
    );
    const lazyImg = screen.getByAltText("External Lazy");
    expect(lazyImg).not.toHaveAttribute("data-next-image");
    expect(lazyImg).toHaveAttribute("loading", "lazy");

    rerender(
      <EntityImage
        src="https://external.example.com/hero.jpg"
        alt="External Priority"
        width={200}
        height={100}
        priority
      />,
    );
    expect(screen.getByAltText("External Priority")).not.toHaveAttribute("loading");
  });

  it("optimizes images matching NEXT_PUBLIC_BACKEND_ORIGIN and falls back on malformed origin or src", async () => {
    const originalPublic = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    const originalBackend = process.env.BACKEND_ORIGIN;

    try {
      vi.resetModules();
      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "https://api.stingymouse.com/";
      const { EntityImage: ConfiguredEntityImage } = await import("./entity-image");

      const { rerender } = render(
        <ConfiguredEntityImage
          src="https://api.stingymouse.com/media/1.png"
          alt="Backend Host"
          width={100}
          height={100}
        />,
      );
      expect(screen.getByAltText("Backend Host")).toHaveAttribute("data-next-image", "true");

      rerender(
        <ConfiguredEntityImage
          src="https://other.example.com/media/2.png"
          alt="Other Host"
          width={100}
          height={100}
        />,
      );
      expect(screen.getByAltText("Other Host")).not.toHaveAttribute("data-next-image");

      rerender(
        <ConfiguredEntityImage
          src="https://api.stingymouse.com:8080/media/2.png"
          alt="Different Port"
          width={100}
          height={100}
        />,
      );
      expect(screen.getByAltText("Different Port")).not.toHaveAttribute("data-next-image");

      rerender(
        <ConfiguredEntityImage
          src="not-a-valid-url"
          alt="Malformed Src"
          width={100}
          height={100}
          fallback={<span>No photo</span>}
        />,
      );
      expect(screen.queryByAltText("Malformed Src")).not.toBeInTheDocument();
      expect(screen.getByText("No photo")).toBeInTheDocument();

      vi.resetModules();
      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "://bad-origin";
      const { EntityImage: InvalidOriginImage } = await import("./entity-image");
      rerender(
        <InvalidOriginImage
          src="https://api.stingymouse.com/media/3.png"
          alt="Invalid Origin"
          width={100}
          height={100}
        />,
      );
      expect(screen.getByAltText("Invalid Origin")).not.toHaveAttribute("data-next-image");
    } finally {
      if (originalPublic === undefined) {
        delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
      } else {
        process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalPublic;
      }
      if (originalBackend === undefined) {
        delete process.env.BACKEND_ORIGIN;
      } else {
        process.env.BACKEND_ORIGIN = originalBackend;
      }
      vi.resetModules();
    }
  });
});

describe("EntityImageCarousel", () => {
  it("renders empty state, single deduplicated image, and interactive multi-image carousel", () => {
    const { rerender } = render(
      <EntityImageCarousel
        images={["", "   "]}
        alt="Product"
        emptyLabel="No gallery"
        emptyClassName="h-40"
      />,
    );
    expect(screen.getByText("No gallery")).toBeInTheDocument();

    // Single deduplicated image in cover and contain modes
    rerender(
      <EntityImageCarousel
        images={[" https://cdn.example/1.jpg ", "https://cdn.example/1.jpg"]}
        alt="Product"
        fit="contain"
      />,
    );
    expect(screen.getByAltText("Product")).toHaveClass("object-contain");
    expect(screen.queryByLabelText("Next image")).not.toBeInTheDocument();

    rerender(
      <EntityImageCarousel images={["https://cdn.example/1.jpg"]} alt="Product" fit="cover" />,
    );
    expect(screen.getByAltText("Product")).toHaveClass("object-cover");

    // Multi-image carousel: prev wrap, prev step, next step, next wrap, dot select, shrink safeIndex
    rerender(
      <EntityImageCarousel
        images={[
          "https://cdn.example/1.jpg",
          "https://cdn.example/2.jpg",
          "https://cdn.example/3.jpg",
        ]}
        alt="Gallery"
        fit="contain"
      />,
    );
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByAltText("Gallery 1")).toHaveClass("object-contain");
    fireEvent.error(screen.getByAltText("Gallery 1"));
    expect(screen.getByText("No image")).toBeInTheDocument();
    expect(screen.getByAltText("Gallery 2")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Previous image"));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Previous image"));
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Next image"));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Next image"));
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Go to image 3"));
    expect(screen.getByText("3 / 3")).toBeInTheDocument();

    // Shrinking images array below currentIndex resets safeIndex to 0
    rerender(
      <EntityImageCarousel
        images={["https://cdn.example/1.jpg", "https://cdn.example/2.jpg"]}
        alt="Gallery"
      />,
    );
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });
});

describe("DetailHeroStats", () => {
  it("returns null when stats array is empty", () => {
    const { container } = render(<DetailHeroStats stats={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sorts stats, renders icons/emojis/counts, and reacts to matching social count events", () => {
    const { rerender } = render(
      <DetailHeroStats
        entityId="item-1"
        entityType="item"
        stats={[
          { label: "Custom", value: "5" },
          { label: "Comments", kind: "comments", value: "12" },
          { label: "Watching", kind: "watching", value: "42" },
          { label: "Likes", kind: "likes", value: "1,200" },
          { label: "Rating", kind: "rating", value: "4.6", count: 25 },
          { label: "Views", kind: "views", value: "3,400" },
          { label: "News", kind: "news", value: "8" },
          { label: "Watch Invalid", kind: "watch", value: "-" },
          { label: "Like Invalid", kind: "like", value: "-" },
        ]}
      />,
    );

    const tooltips = screen.getAllByTestId("antd-tooltip");
    expect(tooltips[0]).toHaveTextContent("3,400");
    expect(tooltips[1]).toHaveTextContent("4.6 (25)");
    expect(screen.getByText("1,200")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("💬")).toBeInTheDocument();
    expect(screen.getByText("👁️")).toBeInTheDocument();
    expect(screen.getByText("📰")).toBeInTheDocument();
    expect(screen.getByText("•")).toBeInTheDocument();

    // Matching social event updates watch and like counts
    act(() => {
      window.dispatchEvent(
        new CustomEvent("entity-social-count-change", {
          detail: { entityId: "item-1", entityType: "item", watchDelta: 2, likeDelta: -1 },
        }),
      );
    });
    expect(screen.getByText("44")).toBeInTheDocument();
    expect(screen.getByText("1,199")).toBeInTheDocument();

    // Matching event without deltas uses 0 fallback
    act(() => {
      window.dispatchEvent(
        new CustomEvent("entity-social-count-change", {
          detail: { entityId: "item-1", entityType: "item" },
        }),
      );
    });
    expect(screen.getByText("44")).toBeInTheDocument();

    // Non-matching entity or empty detail is ignored
    act(() => {
      window.dispatchEvent(
        new CustomEvent("entity-social-count-change", {
          detail: { entityId: "other-id", entityType: "item", watchDelta: 10, likeDelta: 10 },
        }),
      );
      window.dispatchEvent(new CustomEvent("entity-social-count-change"));
    });
    expect(screen.getByText("44")).toBeInTheDocument();
    expect(screen.getByText("1,199")).toBeInTheDocument();

    // Without entityId/entityType listener is skipped
    rerender(<DetailHeroStats stats={[{ label: "Views", value: "99" }]} />);
    expect(screen.getByText("99")).toBeInTheDocument();
  });
});

describe("entity-detail-format helpers and uncovered branches", () => {
  it("covers primitive readers, price formatting, and all relative date units", () => {
    expect(readNumber(5)).toBe(5);
    expect(readNumber("12.5")).toBe(12.5);
    expect(readNumber("bad")).toBeNull();
    expect(readNumber(null)).toBeNull();

    expect(readPublishedState({ published: false })).toBe(false);
    expect(readPublishedState({ published: 0 })).toBe(false);
    expect(readPublishedState({ published: "0" })).toBe(false);
    expect(readPublishedState({ published: " false " })).toBe(false);
    expect(readPublishedState({ published: true })).toBe(true);
    expect(readPublishedState(null)).toBe(true);

    expect(readString(null, ["a"])).toBeNull();
    expect(readString({ a: "  ", b: "ok" }, ["a", "b"])).toBe("ok");
    expect(readString({ a: 123 }, ["a"])).toBeNull();

    expect(readObject(null, "k")).toBeNull();
    expect(readObject({ k: { a: 1 } }, "k")).toEqual({ a: 1 });
    expect(readObject({ k: "str" }, "k")).toBeNull();

    expect(readAverageRating({ stats: { _avg: { rating: 8 } } }, "stats")).toBe(4);
    expect(readAverageRating(null)).toBeNull();
    expect(readAggregateCount({ stats: { _count: "14" } }, "stats")).toBe(14);
    expect(readAggregateCount(null)).toBeNull();

    expect(formatPrice(100)).toBe("$100");
    expect(formatPrice(12.5)).toBe("$12.50");
    expect(formatPrice("100")).toBeNull();

    const now = Date.now();
    expect(formatRelativeDate(null)).toBeNull();
    expect(formatRelativeDate("invalid")).toBeNull();
    expect(formatRelativeDate(new Date(now - 2 * 86400000).toISOString())).toMatch(/day/i);
    expect(formatRelativeDate(new Date(now - 14 * 86400000).toISOString())).toMatch(/week/i);
    expect(formatRelativeDate(new Date(now - 65 * 86400000).toISOString())).toMatch(/month/i);
    expect(formatRelativeDate(new Date(now - 400 * 86400000).toISOString())).toMatch(/year/i);
  });

  it("covers buildTrendOption filtering, parsing, and empty states", () => {
    expect(buildTrendOption(null)).toBeNull();
    expect(buildTrendOption({})).toBeNull();
    expect(buildTrendOption({ default: { timelineData: [] } })).toBeNull();

    const recentDateA = new Date(Date.now() - 30 * 86400000).toISOString();
    const recentDateB = new Date(Date.now() - 10 * 86400000).toISOString();
    const oldDate = new Date(Date.now() - 1000 * 86400000).toISOString();

    // Valid dates but no numeric values returns null
    expect(
      buildTrendOption({
        default: {
          timelineData: [
            { formattedTime: recentDateA, value: [null] },
            { formattedTime: recentDateB, formattedValue: ["---"] },
          ],
        },
      }),
    ).toBeNull();

    // Mixed valid/invalid/old points keeps recent numeric & formattedValue points
    const option = buildTrendOption({
      default: {
        timelineData: [
          { value: [10] }, // missing formattedTime
          { formattedTime: "not-a-date", value: [20] },
          { formattedTime: oldDate, value: [30] },
          { formattedTime: recentDateA, value: [75] },
          { formattedTime: recentDateB, formattedValue: ["88%"] },
        ],
      },
    }) as ModernChartOption | null;

    expect(option).not.toBeNull();
    expect(option?.chart).toBe("bar");
    const trendRows = option && option.chart === "bar" ? option.data : [];
    expect(trendRows.map((row) => row.label)).toEqual([recentDateA, recentDateB]);
    expect(trendRows.map((row) => row.value)).toEqual([75, 88]);
  });

  it("covers readKeywordArticles with valid, missing, and non-array payloads", () => {
    expect(readKeywordArticles(null)).toEqual([]);
    expect(readKeywordArticles({})).toEqual([]);
    expect(readKeywordArticles({ articles: "not-array" })).toEqual([]);
    expect(readKeywordArticles({ articles: [{ title: "Review" }] })).toEqual([
      { title: "Review" },
    ]);
  });
});
