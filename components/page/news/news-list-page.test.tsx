import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NewsListPage } from "./news-list-page";

vi.mock("./news-list-controls", () => ({
  NewsListControls: ({
    typeOptions,
    viewMode,
    onViewModeChange,
    gridLabel = "Grid",
    listLabel = "List",
  }: {
    typeOptions?: Array<{ label: string; href: string; active: boolean }>;
    viewMode?: "grid" | "list";
    onViewModeChange?: (mode: "grid" | "list") => void;
    gridLabel?: string;
    listLabel?: string;
  }) => (
    <div>
      {typeOptions?.map((option) => (
        <a
          key={option.label}
          href={option.href}
          data-active={option.active ? "true" : "false"}
        >
          {option.label}
        </a>
      ))}
      {viewMode && onViewModeChange ? (
        <>
          <button
            type="button"
            aria-pressed={viewMode === "grid"}
            onClick={() => onViewModeChange("grid")}
          >
            {gridLabel}
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
          >
            {listLabel}
          </button>
        </>
      ) : null}
    </div>
  ),
}));

const useAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
  useAuthOrGuest: () => useAuthMock(),
}));

const fetchBackendWithAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (response: unknown) =>
    (response as { data?: unknown } | null)?.data ?? null,
}));

describe("NewsListPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthMock.mockReturnValue({ profile: null });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });
  });

  it("keeps articles visible when their thumbnails are invalid or fail to load", () => {
    const remoteImage = "https://mouse-bucket.s3.us-east-2.amazonaws.com/news-images/article.png";

    render(
      <NewsListPage
        items={[
          {
            id: "remote",
            title: "Article with a remote thumbnail",
            media: [remoteImage],
            bulk_deal: true,
            bulk_quantity: 5,
          },
          { id: "invalid", title: "Article with an invalid thumbnail", media: ["not a URL"] },
        ]}
        page={1}
        sort="created_at"
        totalCount={2}
        includeCrawled={false}
        locale="en"
      />,
    );

    const thumbnail = screen.getByRole("img", { name: "Article with a remote thumbnail" });
    expect(thumbnail).toHaveAttribute("src", remoteImage);
    expect(screen.getByText("No image")).toBeVisible();

    fireEvent.error(thumbnail);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getAllByText("No image")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Open Article with a remote thumbnail" }))
      .toHaveAttribute("href", "/news-detail/remote");
    expect(screen.getByRole("heading", { name: "Article with an invalid thumbnail" })).toBeVisible();
  });

  it("shows occupation tags and highlights them for eligible viewers", async () => {
    useAuthMock.mockReturnValue({ profile: { type: "mil-uuid" } });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        { pkey: "mil-uuid", name: "Military" },
        { pkey: "edu-uuid", name: "Educational" },
      ],
    });

    render(
      <NewsListPage
        items={[
          {
            id: "deal",
            title: "Navy exchange deal",
            buying_condition: ["mil-uuid", "edu-uuid", "unknown-uuid"],
          },
        ]}
        page={1}
        sort="created_at"
        totalCount={1}
        includeCrawled={false}
        locale="en"
      />,
    );

    expect(await screen.findByText("Eligible — Military")).toBeVisible();
    expect(await screen.findByText("Educational")).toBeVisible();
    expect(screen.queryByText("unknown-uuid")).not.toBeInTheDocument();
  });

  it("omits item links in grid view and shows price-low badges beside the item link in list view", () => {
    render(
      <NewsListPage
        items={[
          {
            id: "both",
            title: "Both lows",
            price: 49,
            Item: { pkey: "tablet", name: "Tablet" },
            price_low_tags: ["90_day_low", "all_time_low"],
          },
          { id: "recent", title: "Recent low", price: 59, price_low_tags: ["90_day_low"] },
          { id: "regular", title: "Regular deal", price: 69 },
        ]}
        page={1}
        sort="created_at"
        totalCount={3}
        includeCrawled={false}
        locale="en"
      />,
    );

    const [bothGrid, recentGrid, regularGrid] = screen.getAllByRole("article");
    expect(within(bothGrid).getByText("$49")).toBeVisible();
    expect(within(bothGrid).queryByRole("link", { name: "Tablet" })).not.toBeInTheDocument();
    expect(within(bothGrid).getByText("90-day low")).toBeVisible();
    expect(within(bothGrid).getByText("All-time low")).toBeVisible();
    expect(within(recentGrid).getByText("90-day low")).toBeVisible();
    expect(within(recentGrid).queryByText("All-time low")).not.toBeInTheDocument();
    expect(within(regularGrid).queryByText(/(?:90-day|all-time) low/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "List" }));

    const [bothList] = screen.getAllByRole("article");
    const itemLink = within(bothList).getByRole("link", { name: "Tablet" });
    const badges = within(bothList).getByRole("list");
    expect(itemLink).toHaveAttribute("href", "/item-detail/tablet");
    expect(itemLink.nextElementSibling).toBe(badges);
  });

  it("defaults to grid view, switches between grid and list with localStorage persistence, and renders pagination without a card wrapper", async () => {
    const { container } = render(
      <NewsListPage
        items={[{ id: "n-1", title: "Camera Deal", price: 199 }]}
        page={1}
        sort="created_at"
        totalCount={75}
        includeCrawled={false}
        locale="en"
      />,
    );

    const gridContainer = container.querySelector("[data-news-layout]");
    expect(gridContainer).toHaveAttribute("data-news-layout", "grid");
    expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute("aria-pressed", "true");

    const pagination = screen.getByRole("navigation", { name: "Pagination" });
    expect(pagination.closest(".sm-card")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(gridContainer).toHaveAttribute("data-news-layout", "list");
    expect(window.localStorage.getItem("StingyMouse-News-View-Mode")).toBe("list");

    fireEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(gridContainer).toHaveAttribute("data-news-layout", "grid");
    expect(window.localStorage.getItem("StingyMouse-News-View-Mode")).toBe("grid");
  });

  it("restores saved list view preference from localStorage on mount", async () => {
    window.localStorage.setItem("StingyMouse-News-View-Mode", "list");

    const { container } = render(
      <NewsListPage
        items={[{ id: "n-2", title: "Restored List Deal", price: 99 }]}
        page={1}
        sort="created_at"
        totalCount={1}
        includeCrawled={false}
        locale="en"
      />,
    );

    await waitFor(() => {
      expect(container.querySelector("[data-news-layout]")).toHaveAttribute(
        "data-news-layout",
        "list",
      );
    });
  });

  it("exposes All, News only, and Discussion only filters and preserves the active type in pagination links", () => {
    render(
      <NewsListPage
        items={[{ id: "d-1", title: "Discussion Topic", is_discussion: true }]}
        page={1}
        sort="created_at"
        totalCount={75}
        includeCrawled={true}
        postType="discussion"
        locale="en"
      />,
    );

    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "/news-list/page/1/sort/created_at?includeCrawled=1",
    );
    expect(screen.getByRole("link", { name: "News only" })).toHaveAttribute(
      "href",
      "/news-list/page/1/sort/created_at?includeCrawled=1&type=news",
    );
    const discussionFilter = screen.getByRole("link", { name: "Discussion only" });
    expect(discussionFilter).toHaveAttribute(
      "href",
      "/news-list/page/1/sort/created_at?includeCrawled=1&type=discussion",
    );
    expect(discussionFilter).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/news-list/page/2/sort/created_at?includeCrawled=1&type=discussion",
    );
  });

  it("shows discussion-specific empty copy when filtering by discussions with no results", () => {
    render(
      <NewsListPage
        items={[]}
        page={1}
        sort="created_at"
        totalCount={0}
        includeCrawled={false}
        postType="discussion"
        locale="en"
      />,
    );

    expect(screen.getByText("No matching discussions were found.")).toBeVisible();
  });
});
