import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NewsListPage } from "./news-list-page";

vi.mock("./news-list-controls", () => ({ NewsListControls: () => null }));

const useAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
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

  it("shows each price-low badge on the deal that received it", () => {
    render(
      <NewsListPage
        items={[
          { id: "both", title: "Both lows", price: 49, price_low_tags: ["90_day_low", "all_time_low"] },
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

    const [both, recent, regular] = screen.getAllByRole("article");
    expect(within(both).getByText("$49")).toBeVisible();
    expect(within(both).getByText("90-day low")).toBeVisible();
    expect(within(both).getByText("All-time low")).toBeVisible();
    expect(within(recent).getByText("90-day low")).toBeVisible();
    expect(within(recent).queryByText("All-time low")).not.toBeInTheDocument();
    expect(within(regular).queryByText(/(?:90-day|all-time) low/i)).not.toBeInTheDocument();
  });
});
