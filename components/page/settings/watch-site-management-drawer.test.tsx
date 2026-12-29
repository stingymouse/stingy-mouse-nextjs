import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  fetchBackendWithAuthMock,
  refreshProfileMock,
  siteNotificationSavedRef,
} = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
  refreshProfileMock: vi.fn().mockResolvedValue(undefined),
  siteNotificationSavedRef: {
    current: null as (() => void | Promise<void>) | null,
  },
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: { uid: "u-1" },
    profile: { pkey: "user-1" },
    refreshProfile: refreshProfileMock,
  }),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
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

vi.mock("@/components/page/shared/site-notification-panel", () => ({
  SiteNotificationPanel: ({
    siteId,
    onSaved,
  }: {
    siteId: string;
    onSaved?: () => void | Promise<void>;
  }) => {
    siteNotificationSavedRef.current = onSaved ?? null;
    return (
      <div data-testid="site-notification-panel">
        <span>Site panel: {siteId}</span>
        <button type="button" onClick={() => void onSaved?.()}>
          Save Site Alert
        </button>
      </div>
    );
  },
}));

import { WatchSiteManagementDrawer } from "./watch-site-management-drawer";

describe("WatchSiteManagementDrawer", () => {
  beforeEach(() => {
    fetchBackendWithAuthMock.mockReset();
    refreshProfileMock.mockClear();
  });

  it("renders site alert controls, recent news, and supports removing the bookmark", async () => {
    const onClose = vi.fn();
    const onAlertSaved = vi.fn();
    const onRemoved = vi.fn();

    fetchBackendWithAuthMock.mockImplementation((path: string) => {
      if (path === "/site/recent-news/site-1") {
        return Promise.resolve({
          data: [
            { pkey: "news-1", title: "Costco TV Deal", price: 499 },
          ],
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(
      <AntdApp>
        <WatchSiteManagementDrawer
          open
          site={{
            siteId: "site-1",
            siteName: "Costco Wholesale",
            siteImage: "https://example.com/costco.png",
          }}
          locale="en"
          onClose={onClose}
          onAlertSaved={onAlertSaved}
          onRemoved={onRemoved}
        />
      </AntdApp>,
    );

    expect(screen.getByText("Costco Wholesale")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View site" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByTestId("site-notification-panel")).toHaveTextContent(
      "Site panel: site-1",
    );

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Costco TV Deal" })).toHaveAttribute(
        "href",
        "/news-detail/news-1",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Site Alert" }));
    expect(onAlertSaved).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Remove this bookmark" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: "site-1",
          type: "site",
          enabled: false,
        }),
      });
    });
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });
});
