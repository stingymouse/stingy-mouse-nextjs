import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock } = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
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

  it("loads cached US breaking news with thumbnails and links, expands all 10 headlines, and supports refresh", async () => {
    const breakingArticles = Array.from({ length: 10 }, (_, i) => ({
      uuid: `us-${i + 1}`,
      title: `US Breaking Headline ${i + 1}`,
      description: i === 0 ? "Latest nationwide market update." : null,
      url: i === 0 ? "https://news.example.com/us-1" : null,
      image: i === 0 ? "https://cdn.example.com/us-1.webp" : null,
      source: { name: "AP News" },
      publishedAt: "2026-12-28T12:00:00Z",
    }));

    fetchBackendWithAuthMock.mockResolvedValue({
      status: "ok",
      totalResults: 10,
      updatedAt: "2026-12-28T12:05:00Z",
      articles: breakingArticles,
    });

    render(<MemberHomeNewsFeed locale="en" />);

    expect(
      await screen.findByText("US Breaking Headline 1"),
    ).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/news/breaking");
    expect(
      screen.getByRole("heading", { name: "US Breaking News" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /US Breaking Headline 1/i }),
    ).toHaveAttribute("href", "https://news.example.com/us-1");
    expect(screen.getByAltText("US Breaking Headline 1")).toHaveAttribute(
      "src",
      "https://cdn.example.com/us-1.webp",
    );
    expect(
      screen.getByText("Latest nationwide market update."),
    ).toBeInTheDocument();
    expect(screen.getByText("10 articles")).toBeInTheDocument();
    expect(screen.getByText(/Updated /i)).toBeInTheDocument();
    expect(
      screen.queryByText("US Breaking Headline 10"),
    ).not.toBeInTheDocument();

    // Expand all 10 articles then collapse
    fireEvent.click(
      screen.getByRole("button", { name: /Show all 10 headlines/i }),
    );
    expect(screen.getByText("US Breaking Headline 10")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Show fewer/i }));
    expect(
      screen.queryByText("US Breaking Headline 10"),
    ).not.toBeInTheDocument();

    // Clicking Refresh re-reads from the backend cache endpoint
    const callsBeforeRefresh = fetchBackendWithAuthMock.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /Refresh/i }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock.mock.calls.length).toBe(
        callsBeforeRefresh + 1,
      );
    });
    expect(fetchBackendWithAuthMock).toHaveBeenLastCalledWith("/news/breaking");
  });

  it("renders graceful empty and unavailable fallbacks", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      status: "ok",
      articles: [],
    });

    const { unmount } = render(<MemberHomeNewsFeed locale="en" />);

    expect(
      await screen.findByText(/No breaking news headlines are available/i),
    ).toBeInTheDocument();
    unmount();

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("503 unavailable"));
    render(<MemberHomeNewsFeed locale="en" />);

    expect(
      await screen.findByText(
        /Breaking news headlines are temporarily unavailable/i,
      ),
    ).toBeInTheDocument();
  });

  it("passes user zipcode and tags local headlines with Local badge", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      status: "ok",
      totalResults: 10,
      updatedAt: "2026-12-28T12:05:00Z",
      localLocation: "San Jose, CA",
      articles: [
        ...Array.from({ length: 3 }, (_, i) => ({
          uuid: `sj-${i + 1}`,
          title: `San Jose Local ${i + 1}`,
          url: `https://news.example.com/sj-${i + 1}`,
          image: `https://cdn.example.com/sj-${i + 1}.webp`,
          source: { name: "Mercury News" },
          publishedAt: "2026-12-28T11:30:00Z",
          scope: "local",
          localLabel: "San Jose, CA",
        })),
        ...Array.from({ length: 7 }, (_, i) => ({
          uuid: `us-${i + 1}`,
          title: `US Breaking ${i + 1}`,
          url: `https://news.example.com/us-${i + 1}`,
          source: { name: "AP News" },
          publishedAt: "2026-12-28T12:00:00Z",
          scope: "breaking",
        })),
      ],
    });

    render(<MemberHomeNewsFeed locale="en" zipcode="95113" />);

    expect(await screen.findByText("San Jose Local 1")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/news/breaking?zipcode=95113",
    );
    expect(screen.getByText("San Jose, CA")).toBeInTheDocument();
    expect(screen.getAllByText("Local")).toHaveLength(3);
  });
});
