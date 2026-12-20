import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/search/keyword/apple",
  useSearchParams: () => new URLSearchParams(),
}));

import { SearchPage } from "@/components/page/search/search-page";

describe("SearchPage unified and per-type table views", () => {
  it("renders all 5 entity types in a structured table on the All tab with category footer links", () => {
    render(
      <SearchPage
        keyword="apple"
        activeTab="all"
        brandResults={{
          items: [{ pkey: "b-1", name: "Apple", url: "https://www.apple.com" }],
          totalCount: 1,
          page: 1,
        }}
        itemResults={{
          items: [
            {
              pkey: "i-1",
              name: "Apple MacBook Pro",
              model: "M4",
              year: 2025,
              Brand: { pkey: "b-1", name: "Apple" },
            },
          ],
          totalCount: 87,
          page: 1,
        }}
        siteResults={{
          items: [{ pkey: "s-1", name: "Apple Store", url: "https://store.apple.com" }],
          totalCount: 1,
          page: 1,
        }}
        eventResults={{
          items: [
            {
              pkey: "e-1",
              name: "Apple Fall Event",
              event_type: "Keynote",
              location: "Cupertino",
              start_time: "2026-09-09T17:00:00Z",
              end_time: "2026-09-10T17:00:00Z",
            },
          ],
          totalCount: 1,
          page: 1,
        }}
        newsResults={{
          items: [
            {
              pkey: "n-1",
              title: "Apple AirPods Pro 2 Deal",
              price: "189.99",
              shipping: 0,
              created_at: "2026-12-01T00:00:00Z",
              Site: { pkey: "s-1", name: "Apple Store" },
              Item: { pkey: "i-1", name: "AirPods Pro 2" },
            },
          ],
          totalCount: 20,
          page: 1,
        }}
        counts={{ brands: 1, items: 87, sites: 1, events: 1, news: 20 }}
        newsSort=""
        includeCrawled={false}
        minimumLength={2}
        locale="en"
      />,
    );

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Apple MacBook Pro" })).toHaveAttribute(
      "href",
      "/item-detail/i-1",
    );
    expect(screen.getByRole("link", { name: "Apple Fall Event" })).toHaveAttribute(
      "href",
      "/event-list/view/e-1",
    );
    expect(screen.getByRole("link", { name: "Apple AirPods Pro 2 Deal" })).toHaveAttribute(
      "href",
      "/news-detail/n-1",
    );
    expect(screen.getByText("$189.99")).toBeInTheDocument();
    expect(screen.getByText("Free shipping")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view all 87 items/i })).toHaveAttribute(
      "href",
      "/search/keyword/apple/tab/items",
    );
    expect(screen.getByRole("link", { name: /view all 20 news/i })).toHaveAttribute(
      "href",
      "/search/keyword/apple/tab/news",
    );
  });

  it("renders the events tab empty state and landing page with all 5 catalog cards", () => {
    const { rerender } = render(
      <SearchPage
        keyword="apple"
        activeTab="events"
        brandResults={null}
        itemResults={null}
        siteResults={null}
        eventResults={{ items: [], totalCount: 0, page: 1 }}
        newsResults={null}
        counts={{ brands: 1, items: 87, sites: 1, events: 0, news: 20 }}
        newsSort=""
        includeCrawled={false}
        minimumLength={2}
        locale="en"
      />,
    );

    expect(screen.getByText(/no matching events/i)).toBeInTheDocument();

    rerender(
      <SearchPage
        keyword=""
        activeTab="all"
        brandResults={null}
        itemResults={null}
        siteResults={null}
        eventResults={null}
        newsResults={null}
        counts={{ brands: 0, items: 0, sites: 0, events: 0, news: 0 }}
        newsSort=""
        includeCrawled={false}
        minimumLength={2}
        locale="en"
      />,
    );

    expect(screen.getByRole("link", { name: /events/i })).toHaveAttribute(
      "href",
      "/event-list",
    );
  });
});
