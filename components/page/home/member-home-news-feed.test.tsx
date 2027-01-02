import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock } = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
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

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
}));

import { MemberHomeNewsFeed } from "@/components/page/home/member-home-news-feed";

describe("MemberHomeNewsFeed", () => {
  beforeEach(() => {
    fetchBackendWithAuthMock.mockReset();
  });

  it("loads headlines for the first watched topic, caches topic switches, expands articles, and supports refresh", async () => {
    const sonyArticles = Array.from({ length: 7 }, (_, i) => ({
      title: `Sony Headline ${i + 1}`,
      description: i === 0 ? "Latest Sony audio update." : null,
      url: i === 0 ? "https://news.example.com/sony-1" : null,
      source: { name: "Tech Daily" },
      publishedAt: "2026-12-28T12:00:00Z",
    }));

    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/news?keyword=Sony") {
        return { status: "ok", articles: sonyArticles };
      }
      if (path === "/news?keyword=Costco") {
        return {
          status: "ok",
          articles: [
            {
              title: "Costco Wholesale Q4 results",
              source: "Retail Wire",
              published_at: "2026-12-27T10:00:00Z",
            },
          ],
        };
      }
      return { status: "ok", articles: [] };
    });

    render(
      <MemberHomeNewsFeed
        topics={[
          { key: "brand:b1", keyword: "Sony", kind: "brand" },
          { key: "site:s1", keyword: "Costco", kind: "site" },
          { key: "item:i1", keyword: "PlayStation 5", kind: "item" },
        ]}
        dashboardLoading={false}
        locale="en"
      />,
    );

    expect(await screen.findByText("Sony Headline 1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sony Headline 1/i })).toHaveAttribute(
      "href",
      "https://news.example.com/sony-1",
    );
    expect(screen.getByText("Latest Sony audio update.")).toBeInTheDocument();
    expect(screen.getByText("7 articles")).toBeInTheDocument();
    expect(screen.queryByText("Sony Headline 7")).not.toBeInTheDocument();

    // Expand all 7 articles then collapse
    fireEvent.click(screen.getByRole("button", { name: /Show all 7 headlines/i }));
    expect(screen.getByText("Sony Headline 7")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Show fewer/i }));
    expect(screen.queryByText("Sony Headline 7")).not.toBeInTheDocument();

    // Switch to Costco topic
    fireEvent.click(screen.getByRole("button", { name: "Costco" }));
    expect(await screen.findByText("Costco Wholesale Q4 results")).toBeInTheDocument();
    expect(screen.getByText("1 article")).toBeInTheDocument();

    // Switching back to Sony uses cached result without another fetch
    const callsBeforeBack = fetchBackendWithAuthMock.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Sony" }));
    expect(await screen.findByText("Sony Headline 1")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock.mock.calls.length).toBe(callsBeforeBack);

    // Clicking Refresh bypasses cache and re-fetches Sony
    fireEvent.click(screen.getByRole("button", { name: /Refresh/i }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock.mock.calls.length).toBe(callsBeforeBack + 1);
    });
  });

  it("shows empty-topics prompt when user has no watched topics and allows custom search", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      status: "ok",
      articles: [
        {
          title: "Nintendo Switch 2 rumor roundup",
          source: { name: "Game Press" },
        },
      ],
    });

    render(
      <MemberHomeNewsFeed
        topics={[]}
        dashboardLoading={false}
        locale="en"
      />,
    );

    expect(
      screen.getByText(/Bookmark brands, stores, or items to see tailored headlines/i),
    ).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();

    const searchInput = screen.getByPlaceholderText("Search any topic…");
    fireEvent.change(searchInput, { target: { value: "Nintendo" } });
    fireEvent.keyDown(searchInput, { key: "Enter", code: "Enter", keyCode: 13 });

    expect(await screen.findByText("Nintendo Switch 2 rumor roundup")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/news?keyword=Nintendo");
  });

  it("renders graceful empty and unavailable fallbacks", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({ status: "ok", articles: [] });

    const { rerender } = render(
      <MemberHomeNewsFeed
        topics={[{ key: "brand:b1", keyword: "NicheBrand", kind: "brand" }]}
        dashboardLoading={false}
        locale="en"
      />,
    );

    expect(
      await screen.findByText(/No recent headlines found for “NicheBrand”/i),
    ).toBeInTheDocument();

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("503 unavailable"));
    rerender(
      <MemberHomeNewsFeed
        topics={[{ key: "brand:b2", keyword: "Apple", kind: "brand" }]}
        dashboardLoading={false}
        locale="en"
      />,
    );

    expect(
      await screen.findByText(/Live news headlines are temporarily unavailable/i),
    ).toBeInTheDocument();
  });
});
