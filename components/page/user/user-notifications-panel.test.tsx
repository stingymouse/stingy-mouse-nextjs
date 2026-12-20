import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { useNotificationsMock, dismissMock, markAllReadMock, pushMock } = vi.hoisted(() => ({
  useNotificationsMock: vi.fn(),
  dismissMock: vi.fn(),
  markAllReadMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("@/lib/notifications", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/notifications")>();
  return {
    ...actual,
    useNotifications: (enabled: boolean) => useNotificationsMock(enabled),
    dismissNotification: (id: string) => dismissMock(id),
    markAllNotificationsRead: () => markAllReadMock(),
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { UserNotificationsPanel } from "@/components/page/user/user-notifications-panel";

const notifications = [
  {
    id: "n-1",
    kind: "news",
    entityId: "e-1",
    title: "New deal on watched item",
    message: "Price dropped",
    createdAt: "2026-01-02T03:04:05Z",
  },
  {
    id: "n-2",
    kind: "event",
    entityId: "e-2",
    title: "Event update",
    message: null,
    createdAt: null,
  },
];

describe("UserNotificationsPanel", () => {
  it("renders unread notifications with detail links", () => {
    useNotificationsMock.mockReturnValue({
      notifications,
      unreadCount: notifications.length,
      loaded: true,
    });

    render(<UserNotificationsPanel enabled />);

    expect(screen.getByText("New deal on watched item")).toBeTruthy();
    expect(screen.getByText("Price dropped")).toBeTruthy();
    const link = screen.getByRole("link", {
      name: /Notifications: New deal on watched item/i,
    });
    expect(link.getAttribute("href")).toBe("/news-detail/e-1");
  });

  it("dismisses on click (not hover) and falls back to settings for unknown kinds", () => {
    dismissMock.mockClear();
    pushMock.mockClear();
    useNotificationsMock.mockReturnValue({
      notifications,
      unreadCount: notifications.length,
      loaded: true,
    });

    render(<UserNotificationsPanel enabled />);

    const newsLink = screen.getByRole("link", {
      name: /Notifications: New deal on watched item/i,
    });
    fireEvent.mouseEnter(newsLink);
    expect(dismissMock).not.toHaveBeenCalled();

    fireEvent.click(newsLink);
    expect(dismissMock).toHaveBeenCalledWith("n-1");

    const fallbackButton = screen.getByRole("button", { name: /Event update/i });
    fireEvent.click(fallbackButton);
    expect(dismissMock).toHaveBeenCalledWith("n-2");
    expect(pushMock).toHaveBeenCalledWith("/user-panel");

    fireEvent.keyDown(fallbackButton, { key: "Enter" });
    expect(pushMock).toHaveBeenCalledTimes(2);
  });

  it("renders nothing when disabled or empty", () => {
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      loaded: true,
    });

    const { rerender } = render(<UserNotificationsPanel enabled />);
    expect(screen.queryByLabelText("Notifications")).toBeNull();

    useNotificationsMock.mockReturnValue({
      notifications,
      unreadCount: notifications.length,
      loaded: true,
    });
    rerender(<UserNotificationsPanel enabled={false} />);
    expect(screen.queryByLabelText("Notifications")).toBeNull();
  });

  it("marks all notifications read from the header button", () => {
    useNotificationsMock.mockReturnValue({
      notifications,
      unreadCount: notifications.length,
      loaded: true,
    });

    render(<UserNotificationsPanel enabled />);
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));

    expect(markAllReadMock).toHaveBeenCalled();
  });

  it("shows a discount badge on price alert rows", () => {
    useNotificationsMock.mockReturnValue({
      notifications: [
        {
          id: "n-pa",
          kind: "price_alert",
          entityId: "item-1",
          title: "Price update: Hat",
          message: "$42.50 at Acme · Nike",
          payload: { itemPkey: "item-1", discount: 12.5, criteriaType: "percentlast" },
          createdAt: "2026-01-02T03:04:05Z",
        },
      ],
      unreadCount: 1,
      loaded: true,
    });

    render(<UserNotificationsPanel enabled />);

    expect(screen.getByText("-12.5%")).toBeTruthy();
    const link = screen.getByRole("link", { name: /Price update: Hat/i });
    expect(link.getAttribute("href")).toBe("/item-detail/item-1");
  });
});