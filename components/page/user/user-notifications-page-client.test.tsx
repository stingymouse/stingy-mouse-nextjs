import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  useNotificationsMock,
  dismissNotificationMock,
  markAllNotificationsReadMock,
  refreshNotificationsMock,
  fetchNotificationHistoryMock,
  pushMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useNotificationsMock: vi.fn(),
  dismissNotificationMock: vi.fn(),
  markAllNotificationsReadMock: vi.fn(),
  refreshNotificationsMock: vi.fn(),
  fetchNotificationHistoryMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/notifications",
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/lib/notifications", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/notifications")>();
  return {
    ...actual,
    useNotifications: (enabled: boolean) => useNotificationsMock(enabled),
    dismissNotification: (id: string) => dismissNotificationMock(id),
    markAllNotificationsRead: () => markAllNotificationsReadMock(),
    refreshNotifications: () => refreshNotificationsMock(),
    fetchNotificationHistory: (status: "read" | "all") =>
      fetchNotificationHistoryMock(status),
  };
});

import { UserNotificationsPageClient } from "./user-notifications-page-client";

const SAMPLE_NOTIFICATIONS = [
  {
    id: "n-msg",
    kind: "user",
    entityId: "u-1",
    title: "New message from Ada",
    message: "Check out this deal!",
    createdAt: "2026-04-10T10:00:00Z",
  },
  {
    id: "n-price",
    kind: "price_alert",
    entityId: "item-1",
    title: "Price drop on Sony Headphones",
    message: "$249.99 at Best Buy",
    payload: { itemPkey: "item-1", discount: 15, criteriaType: "percentlast" },
    createdAt: "2026-04-10T11:00:00Z",
  },
  {
    id: "n-req",
    kind: "request",
    entityId: "req-1",
    title: "Account closure request accepted",
    message: "Processed by moderator",
    payload: { requestId: "req-1", status: "accepted", action: "completed" },
    createdAt: "2026-04-10T12:00:00Z",
  },
];

describe("UserNotificationsPageClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    refreshNotificationsMock.mockResolvedValue(undefined);
    markAllNotificationsReadMock.mockResolvedValue(undefined);
    fetchNotificationHistoryMock.mockResolvedValue([]);
  });

  it("prompts guests to sign in", () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      loaded: false,
    });

    render(<UserNotificationsPageClient />);

    expect(
      screen.getByRole("heading", {
        name: "Sign in to view your notifications",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fnotifications",
    );
  });

  it("lists notifications, filters by category, dismisses individually, refreshes, and marks all read", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", notification: 1 },
      loading: false,
    });
    useNotificationsMock.mockReturnValue({
      notifications: SAMPLE_NOTIFICATIONS,
      unreadCount: 3,
      loaded: true,
    });

    render(<UserNotificationsPageClient />);

    expect(screen.getByRole("heading", { name: "Notifications" })).toBeTruthy();
    expect(screen.getByText("3 unread")).toBeTruthy();
    expect(
      screen.getByRole("switch", { name: "In-app notifications" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("switch", { name: "Out-of-app notifications" }),
    ).toBeTruthy();
    expect(screen.getByText("New message from Ada")).toBeTruthy();
    expect(screen.getByText("Price drop on Sony Headphones")).toBeTruthy();
    expect(screen.getByText("Account closure request accepted")).toBeTruthy();
    expect(screen.getByText("-15.0%")).toBeTruthy();

    // Filter to Requests only
    fireEvent.click(screen.getByRole("button", { name: /Requests/i }));
    expect(
      screen.getByRole("link", {
        name: /Notifications: Account closure request accepted/i,
      }),
    ).toHaveAttribute("href", "/user-panel/request");
    expect(screen.queryByText("New message from Ada")).toBeNull();

    // Filter to Messages only
    fireEvent.click(screen.getByRole("button", { name: /Messages/i }));
    expect(screen.getByText("New message from Ada")).toBeTruthy();
    expect(screen.queryByText("Price drop on Sony Headphones")).toBeNull();

    // Dismiss individual notification via its Mark read button
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark read: New message from Ada",
      }),
    );
    expect(dismissNotificationMock).toHaveBeenCalledWith("n-msg");

    // Refresh
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => {
      expect(refreshNotificationsMock).toHaveBeenCalledTimes(1);
    });

    // Mark all read
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    expect(markAllNotificationsReadMock).toHaveBeenCalledTimes(1);
  });

  it("switches between Unread, Read, and All views via fetchNotificationHistory", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", notification: 1 },
      loading: false,
    });
    useNotificationsMock.mockReturnValue({
      notifications: [SAMPLE_NOTIFICATIONS[0]],
      unreadCount: 1,
      loaded: true,
    });
    fetchNotificationHistoryMock.mockResolvedValueOnce([
      {
        id: "n-old",
        kind: "brand",
        entityId: "b-1",
        title: "Brand published: Sony",
        message: "Your brand has been published.",
        createdAt: "2026-04-09T10:00:00Z",
        readAt: "2026-04-09T12:00:00Z",
      },
    ]);

    render(<UserNotificationsPageClient />);

    expect(screen.getByText("New message from Ada")).toBeTruthy();

    fireEvent.click(screen.getByText("Read"));
    await waitFor(() => {
      expect(fetchNotificationHistoryMock).toHaveBeenCalledWith("read");
    });
    expect(await screen.findByText("Brand published: Sony")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Mark read: Brand published: Sony/ }),
    ).toBeNull();
  });

  it("highlights the out-of-app notification switch when linked with ?highlight=out-app", () => {
    window.history.replaceState(null, "", "/notifications?highlight=out-app");
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", notification: 1, external_notification: 1 },
      loading: false,
    });
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      loaded: true,
    });

    render(<UserNotificationsPageClient />);

    const inAppSwitch = screen.getByRole("switch", {
      name: "In-app notifications",
    });
    const externalSwitch = screen.getByRole("switch", {
      name: "Out-of-app notifications",
    });
    expect(inAppSwitch.closest('[data-highlighted="true"]')).toBeNull();
    expect(
      externalSwitch.closest('[data-highlighted="true"]'),
    ).not.toBeNull();
    window.history.replaceState(null, "", "/notifications");
  });

  it("shows a muted banner and empty state when in-app notifications are turned off", () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1", notification: 0 },
      loading: false,
    });
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      loaded: true,
    });

    render(<UserNotificationsPageClient />);

    expect(
      screen.getByText(/In-app notifications are currently turned off/i),
    ).toBeTruthy();
    expect(screen.getByText("All caught up")).toBeTruthy();
  });
});
