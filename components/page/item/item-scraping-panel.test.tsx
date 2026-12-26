import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuthMock, fetchBackendWithAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: { data?: unknown } | null | undefined) =>
    payload && typeof payload === "object" && "data" in payload
      ? (payload.data ?? null)
      : (payload ?? null),
}));

import { ItemScrapingPanel } from "./item-scraping-panel";

const samplePayload = {
  item_id: "item-1",
  supported_sites: [
    { key: "amazon", siteName: "Amazon", domains: ["amazon.com", "amzn.to", "a.co"] },
  ],
  summary: {
    total: 2,
    enabled: 1,
    disabled: 1,
    first_scraped_at: "2026-01-01T10:00:00.000Z",
    last_scraped_at: "2026-06-15T12:30:00.000Z",
  },
  targets: [
    {
      pkey: "target-1",
      item_id: "item-1",
      site_id: "site-amz",
      url: "https://www.amazon.com/dp/B0C1234567",
      enabled: true,
      source: "manual",
      created_by: "user-1",
      first_scraped_at: "2026-01-01T10:00:00.000Z",
      last_scraped_at: "2026-06-15T12:30:00.000Z",
      last_status: "success",
      last_error_message: null,
      last_price: "199.99",
      last_shipping: "0",
      last_news_id: "news-42",
      created_at: "2026-01-01T09:00:00.000Z",
      updated_at: "2026-06-15T12:30:00.000Z",
      Site: { pkey: "site-amz", name: "Amazon", image: null },
      News: {
        pkey: "news-42",
        title: "Sample Amazon Deal",
        price: "199.99",
        shipping: "0",
        created_at: "2026-06-15T12:30:00.000Z",
      },
    },
    {
      pkey: "target-2",
      item_id: "item-1",
      site_id: "site-amz",
      url: "https://www.amazon.com/dp/B0D7654321",
      enabled: false,
      source: "migrated",
      created_by: null,
      first_scraped_at: null,
      last_scraped_at: null,
      last_status: null,
      last_error_message: null,
      last_price: null,
      last_shipping: null,
      last_news_id: null,
      created_at: "2026-01-02T09:00:00.000Z",
      updated_at: "2026-01-02T09:00:00.000Z",
      Site: { pkey: "site-amz", name: "Amazon", image: null },
      News: null,
    },
  ],
};

function renderPanel() {
  return render(
    <AntdApp>
      <ItemScrapingPanel entityId="item-1" />
    </AntdApp>,
  );
}

describe("ItemScrapingPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchBackendWithAuthMock.mockResolvedValue({ data: samplePayload });
  });

  it("blocks guests with a sign-in notice and does not fetch targets", () => {
    useAuthMock.mockReturnValue({ loading: false, profile: null });

    renderPanel();

    expect(screen.getByText("Sign in required")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("renders a read-only table with Enabled/Disabled status for normal users", async () => {
    useAuthMock.mockReturnValue({
      loading: false,
      profile: { pkey: "u-1", role: "user" },
    });

    renderPanel();

    await waitFor(() => {
      expect(screen.getByText("https://www.amazon.com/dp/B0C1234567")).toBeInTheDocument();
    });

    expect(screen.getByText("1 enabled · 1 disabled")).toBeInTheDocument();
    expect(screen.getAllByText("Enabled").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Disabled").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Sample Amazon Deal" })).toHaveAttribute(
      "href",
      "/news-detail/news-42",
    );
    expect(screen.queryByText("Add Scraping URL")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });

  it("allows moderators/admins to validate, add, and toggle scraping URLs", async () => {
    useAuthMock.mockReturnValue({
      loading: false,
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
    });

    renderPanel();

    await waitFor(() => {
      expect(screen.getByText("Add Scraping URL")).toBeInTheDocument();
    });

    expect(screen.getByText("Available sites: Amazon (amazon.com)")).toBeInTheDocument();

    const urlInput = screen.getByLabelText("Scraping URL");
    const addButton = screen.getByRole("button", { name: "Add URL" });
    expect(addButton).toBeDisabled();

    // Unsupported site stays disabled
    fireEvent.change(urlInput, {
      target: { value: "https://www.bestbuy.com/site/12345" },
    });
    expect(addButton).toBeDisabled();

    // Supported Amazon URL enables submit and posts to backend
    fireEvent.change(urlInput, {
      target: { value: "https://www.amazon.com/dp/B0NEW12345" },
    });
    expect(addButton).not.toBeDisabled();

    fireEvent.click(addButton);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/item/item-1",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            url: "https://www.amazon.com/dp/B0NEW12345",
            enabled: true,
          }),
        }),
      );
    });

    // Toggle first target's Enabled switch
    const switches = screen.getAllByRole("switch");
    // switches[0] is the "Add Scraping URL" enabled switch; switches[1] is target-1's switch
    fireEvent.click(switches[1]);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/target-1",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ enabled: false }),
        }),
      );
    });
  });
});
