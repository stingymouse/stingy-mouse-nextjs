import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock, messageSuccessMock, messageErrorMock } =
  vi.hoisted(() => ({
    fetchBackendWithAuthMock: vi.fn(),
    messageSuccessMock: vi.fn(),
    messageErrorMock: vi.fn(),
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

vi.mock("@/components/providers/locale-provider", () => ({
  useLocaleOrDefault: () => "en",
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (value: { data?: unknown }) => value?.data,
}));

vi.mock("antd", async (importOriginal) => {
  const actual = await importOriginal<typeof import("antd")>();
  return {
    ...actual,
    App: {
      ...actual.App,
      useApp: () => ({
        message: {
          success: messageSuccessMock,
          error: messageErrorMock,
        },
      }),
    },
  };
});

import { AdminScrapingTargetsPanel } from "./admin-scraping-targets-panel";

const SAMPLE_OVERVIEW = {
  supported_sites: [
    {
      key: "amazon",
      siteName: "Amazon",
      domains: ["amazon.com", "amzn.to", "a.co"],
    },
  ],
  summary: {
    total_items: 2,
    total_targets: 3,
    enabled_targets: 2,
    disabled_targets: 1,
    failing_targets: 1,
  },
  items: [
    {
      item_id: "item-1",
      item: {
        pkey: "item-1",
        name: "Sony Alpha A7",
        image: null,
        disable_scraping: false,
        brand_name: "Sony",
      },
      target_count: 2,
      enabled_count: 1,
      disabled_count: 1,
      error_count: 1,
      latest_added_at: "2026-12-20T12:00:00Z",
      last_scraped_at: "2026-12-21T12:00:00Z",
      targets: [
        {
          pkey: "target-1",
          item_id: "item-1",
          site_id: "site-amz",
          url: "https://www.amazon.com/dp/B09JQMJHXY",
          enabled: true,
          source: "manual",
          created_by: "u-1",
          first_scraped_at: "2026-12-20T12:00:00Z",
          last_scraped_at: "2026-12-21T12:00:00Z",
          last_status: "success",
          last_error_message: null,
          last_price: 1998,
          last_shipping: 0,
          last_news_id: "news-1",
          created_at: "2026-12-20T12:00:00Z",
          updated_at: "2026-12-21T12:00:00Z",
          Site: { pkey: "site-amz", name: "Amazon", image: null },
          News: {
            pkey: "news-1",
            title: "Sony A7 Holiday Drop",
            price: 1998,
            shipping: 0,
          },
        },
        {
          pkey: "target-2",
          item_id: "item-1",
          site_id: "site-amz",
          url: "https://www.amazon.com/dp/B000000002",
          enabled: false,
          source: "news",
          created_by: "u-1",
          first_scraped_at: null,
          last_scraped_at: null,
          last_status: "failed",
          last_error_message: "Timeout",
          last_price: null,
          last_shipping: null,
          last_news_id: null,
          created_at: "2026-12-19T12:00:00Z",
          updated_at: "2026-12-19T12:00:00Z",
          Site: { pkey: "site-amz", name: "Amazon", image: null },
          News: null,
        },
      ],
    },
    {
      item_id: "item-2",
      item: {
        pkey: "item-2",
        name: "Apple AirPods Pro",
        image: "https://cdn.example.com/airpods.png",
        disable_scraping: true,
        brand_name: "Apple",
      },
      target_count: 1,
      enabled_count: 1,
      disabled_count: 0,
      error_count: 0,
      latest_added_at: "2026-12-18T12:00:00Z",
      last_scraped_at: null,
      targets: [
        {
          pkey: "target-3",
          item_id: "item-2",
          site_id: "site-amz",
          url: "https://www.amazon.com/dp/B0CHWRXH8B",
          enabled: true,
          source: "manual",
          created_by: "u-1",
          first_scraped_at: null,
          last_scraped_at: null,
          last_status: null,
          last_error_message: null,
          last_price: 189.99,
          last_shipping: 0,
          last_news_id: null,
          created_at: "2026-12-18T12:00:00Z",
          updated_at: "2026-12-18T12:00:00Z",
          Site: { pkey: "site-amz", name: "Amazon", image: null },
          News: null,
        },
      ],
    },
  ],
};

describe("AdminScrapingTargetsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path.startsWith("/scrape-target/overview")) {
        return { data: SAMPLE_OVERVIEW };
      }
      if (path === "/search/item") {
        return {
          data: [
            {
              pkey: "item-new",
              name: "LG C4 OLED TV",
              Brand: { pkey: "b-lg", name: "LG" },
            },
          ],
        };
      }
      return { data: { pkey: "ok" } };
    });
  });

  it("renders summary KPIs, expandable item rows, and edits, toggles, and deletes nested URLs", async () => {
    const onCountChange = vi.fn();
    render(<AdminScrapingTargetsPanel onCountChange={onCountChange} />);

    await waitFor(() => {
      expect(screen.getByText("Sony Alpha A7")).toBeInTheDocument();
      expect(screen.getByText("Apple AirPods Pro")).toBeInTheDocument();
    });
    expect(onCountChange).toHaveBeenCalledWith(2);
    expect(screen.getByText("2 enabled · 1 disabled")).toBeInTheDocument();
    expect(screen.getByText("Scraping disabled")).toBeInTheDocument();
    expect(screen.getByText("1 failing")).toBeInTheDocument();

    // Expand Sony Alpha A7 row to inspect and manage its scraping URLs
    const expandButtons = screen.getAllByRole("button", { name: /expand row/i });
    fireEvent.click(expandButtons[0]);

    expect(
      await screen.findByText("https://www.amazon.com/dp/B09JQMJHXY"),
    ).toBeInTheDocument();
    expect(screen.getByText("Sony A7 Holiday Drop")).toBeInTheDocument();
    expect(screen.getByText("$1998.00")).toBeInTheDocument();

    // Toggle enabled switch on target-1
    fireEvent.click(
      screen.getByRole("switch", {
        name: "Enabled: https://www.amazon.com/dp/B09JQMJHXY",
      }),
    );
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/target-1",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ enabled: false }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Scraping URL disabled.");
    });

    // Edit target-1 URL
    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    fireEvent.click(editButtons[0]);
    const editInput = await screen.findByLabelText("Edit scraping URL");
    fireEvent.change(editInput, {
      target: { value: "https://www.amazon.com/dp/B0NEWVALUE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/target-1",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({
            url: "https://www.amazon.com/dp/B0NEWVALUE",
            enabled: true,
          }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Scrape URL updated.");
    });

    // Delete target-1 via Popconfirm
    const removeButtons = screen.getAllByRole("button", { name: "Remove" });
    fireEvent.click(removeButtons[0]);
    const confirmRemove = (
      await screen.findAllByRole("button", { name: "Remove" })
    ).at(-1);
    fireEvent.click(confirmRemove as HTMLElement);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/target-1",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Scrape URL removed.");
    });
  });

  it("lets staff search any item and add a scraping URL without leaving the page, and also supports per-item Add URL", async () => {
    render(<AdminScrapingTargetsPanel />);

    await waitFor(() => {
      expect(screen.getByText("Sony Alpha A7")).toBeInTheDocument();
    });

    // Open global Add scraping target modal
    fireEvent.click(
      screen.getByRole("button", { name: /add scraping target/i }),
    );
    const addSubmit = await screen.findByRole("button", { name: "Add target" });
    expect(addSubmit).toBeDisabled();

    // Search for an item by name (2+ chars)
    const itemSearchInput = screen.getByRole("combobox", {
      name: "Search catalog item",
    });
    fireEvent.mouseDown(itemSearchInput);
    fireEvent.change(itemSearchInput, { target: { value: "LG" } });

    await waitFor(
      () => {
        expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
          "/search/item",
          expect.objectContaining({ method: "POST" }),
        );
      },
      { timeout: 1000 },
    );

    const option = await screen.findByText("LG C4 OLED TV (LG)");
    fireEvent.click(option);

    // Enter unsupported URL -> stays disabled
    const urlInput = screen.getByLabelText("Scraping URL");
    fireEvent.change(urlInput, {
      target: { value: "https://www.bestbuy.com/product/123" },
    });
    expect(addSubmit).toBeDisabled();

    // Enter supported Amazon URL -> submits POST /scrape-target/item/item-new
    fireEvent.change(urlInput, {
      target: { value: "https://www.amazon.com/dp/B0CVRMWPH8" },
    });
    expect(addSubmit).not.toBeDisabled();
    fireEvent.click(addSubmit);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/item/item-new",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            url: "https://www.amazon.com/dp/B0CVRMWPH8",
            enabled: true,
          }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Scrape URL added.");
    });

    // Also open per-row Add URL modal for Sony Alpha A7
    const rowAddButtons = screen.getAllByRole("button", { name: /add url/i });
    fireEvent.click(rowAddButtons[0]);
    expect(
      await screen.findByText("Add scraping URL for Sony Alpha A7 (Sony)"),
    ).toBeInTheDocument();
  });

  it("refetches overview when search query changes and surfaces load errors", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<AdminScrapingTargetsPanel />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/overview",
      );
    });

    const filterInput = screen.getByLabelText("Filter scraping targets");
    fireEvent.change(filterInput, { target: { value: "sony" } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/scrape-target/overview?q=sony",
      );
    });

    // Verify load failure alert
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("overview down"));
    fireEvent.change(filterInput, { target: { value: "error-case" } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    expect(await screen.findByText("overview down")).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
