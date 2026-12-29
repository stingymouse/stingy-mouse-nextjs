import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import { BackendHttpError } from "@/lib/auth-backend-client";
import { WatchItemManagementPanel } from "./watch-item-management-panel";

const {
  useAuthMock,
  refreshProfileMock,
  routerReplaceMock,
  fetchBackendWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  refreshProfileMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
}));

vi.mock("antd", () => {
  const antdMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
  };

  return {
    App: {
      useApp: () => ({ message: antdMessage }),
    },
    Button: ({
      children,
      onClick,
      loading,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      loading?: boolean;
    }) => (
      <button type="button" onClick={onClick} data-loading={loading ? "true" : "false"}>
        {children}
      </button>
    ),
    Skeleton: () => <div data-testid="overview-skeleton">Loading overview</div>,
  };
});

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

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/components/page/shared/price-notification-panel", () => ({
  PriceNotificationPanel: ({ itemId }: { itemId: string }) => (
    <div data-testid="embedded-price-notification-panel">{itemId}</div>
  ),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  };
});

const settingsMessages = getCommonMessages("en").settings;

describe("WatchItemManagementPanel", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    refreshProfileMock.mockReset();
    routerReplaceMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    refreshProfileMock.mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1" },
      refreshProfile: refreshProfileMock,
    });
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("loads and displays item overview details including total price, site, brand, family, and drawer styles", async () => {
    let resolveOverview: ((value: unknown) => void) | undefined;
    fetchBackendWithAuthMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOverview = resolve;
        }),
    );

    render(
      <WatchItemManagementPanel
        item={{
          pkey: "item-10",
          name: "Sony WH-1000XM5",
          image: "https://cdn.example.com/xm5.jpg",
          updated_at: "2026-05-15T12:00:00.000Z",
        }}
        itemId="item-10"
        locale="en"
        settingsMessages={settingsMessages}
        embeddedInDrawer
        formatDate={(value) => (value ? "May 15, 2026" : null)}
      />,
    );

    expect(screen.getByRole("img", { name: "Sony WH-1000XM5" })).toHaveAttribute(
      "src",
      "https://cdn.example.com/xm5.jpg",
    );
    expect(screen.getByRole("heading", { name: "Sony WH-1000XM5" })).toBeInTheDocument();
    expect(screen.getByText("May 15, 2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: settingsMessages.itemCta })).toHaveAttribute(
      "href",
      "/item-detail/item-10",
    );
    expect(screen.getByTestId("embedded-price-notification-panel")).toHaveTextContent("item-10");

    await waitFor(() => {
      expect(screen.getByTestId("overview-skeleton")).toBeInTheDocument();
    });

    resolveOverview?.({
      data: {
        News: [
          {
            price: 349.99,
            shipping: 10,
            incentive_amount: 50,
            created_at: "2026-05-18T08:00:00.000Z",
            Site: { pkey: "site-1", name: "Best Buy" },
          },
        ],
        Brand: { pkey: "brand-sony", name: "Sony" },
        Item_family: { pkey: "fam-anc", name: "ANC Headphones" },
      },
    });

    await waitFor(() => {
      expect(screen.getByText("$309.99")).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: "Best Buy" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByRole("link", { name: "Sony" })).toHaveAttribute(
      "href",
      "/brand-detail/brand-sony",
    );
    expect(screen.getByRole("link", { name: "ANC Headphones" })).toHaveAttribute(
      "href",
      "/brand-detail/brand-sony/family/fam-anc",
    );

    // Drawer panel uses @container and semantic dark-mode tokens (no hardcoded light bg-white/slate-900)
    const root = screen.getByRole("heading", { name: "Sony WH-1000XM5" }).closest(".\\@container");
    expect(root).not.toBeNull();
    expect(root?.innerHTML).not.toContain("bg-[#fbfefe]");
    expect(root?.innerHTML).not.toContain("bg-white/85");
  });

  it("renders placeholders when image, date, news, site, or brand data are absent", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        News: [],
      },
    });

    const { rerender } = render(
      <WatchItemManagementPanel
        item={{ pkey: "item-empty" }}
        itemId="item-empty"
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => null}
      />,
    );

    expect(screen.getByText(settingsMessages.watchList.noImage)).toBeInTheDocument();
    expect(screen.getByText(settingsMessages.watchList.watched)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(settingsMessages.watchList.overviewEmpty)).toBeInTheDocument();
    });

    // Switch itemId to trigger overview reload with a News record lacking site and valid date
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        News: [{ price: 25, created_at: "   " }],
      },
    });

    rerender(
      <WatchItemManagementPanel
        item={{ pkey: "item-partial", name: "Desk Lamp" }}
        itemId="item-partial"
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => null}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("$25")).toBeInTheDocument();
    });
    expect(screen.getByText(new RegExp(settingsMessages.unknownDate))).toBeInTheDocument();
  });

  it("shows an error toast when overview loading fails", async () => {
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("Overview failed"));

    render(
      <WatchItemManagementPanel
        item={{ pkey: "item-err", name: "Monitor" }}
        itemId="item-err"
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => null}
      />,
    );

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(settingsMessages.watchList.overviewLoadError);
    });
    expect(screen.getByText(settingsMessages.watchList.overviewEmpty)).toBeInTheDocument();
  });

  it("handles unwatch success and unwatch error paths", async () => {
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({ data: { News: [] } })
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 500,
          statusText: "Server Error",
          path: "/user-watch/watch",
          payload: { message: "Could not remove watch" },
        }),
      )
      .mockResolvedValueOnce({ data: { ok: true } });
    refreshProfileMock.mockRejectedValueOnce(new Error("Profile refresh failed"));

    render(
      <WatchItemManagementPanel
        item={{ pkey: "item-watch", name: "SSD" }}
        itemId="item-watch"
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => null}
      />,
    );

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/item/overview/item-watch");
    });

    const unwatchButton = screen.getByRole("button", { name: settingsMessages.watchList.unwatch });

    // First click fails
    fireEvent.click(unwatchButton);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Could not remove watch");
    });
    expect(unwatchButton).toHaveAttribute("data-loading", "false");
    expect(routerReplaceMock).not.toHaveBeenCalled();

    // Second click succeeds (even if refreshProfile rejects)
    fireEvent.click(unwatchButton);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/user-watch/watch", {
        method: "PUT",
        body: JSON.stringify({
          id: "item-watch",
          type: "item",
          enabled: false,
        }),
      });
    });

    expect(messageSuccessMock).toHaveBeenCalledWith(settingsMessages.watchList.unwatchSuccess);
    expect(routerReplaceMock).toHaveBeenCalledWith(
      "/home?section=watchlists&tab=item#watchlists",
    );
  });
});
