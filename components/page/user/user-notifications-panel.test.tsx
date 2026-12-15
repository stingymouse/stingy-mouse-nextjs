import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { useNotificationsMock, dismissMock, pushMock } = vi.hoisted(() => ({
  useNotificationsMock: vi.fn(),
  dismissMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("@/lib/notifications", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/notifications")>();
  return {
    ...actual,
    useNotifications: (enabled: boolean) => useNotificationsMock(enabled),
    dismissNotification: (id: string) => dismissMock(id),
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

  it("dismisses on hover and falls back to settings for unknown kinds", () => {
    useNotificationsMock.mockReturnValue({
      notifications,
      unreadCount: notifications.length,
      loaded: true,
    });

    render(<UserNotificationsPanel enabled />);

    fireEvent.mouseEnter(
      screen.getByRole("link", { name: /Notifications: New deal on watched item/i }),
    );
    expect(dismissMock).toHaveBeenCalledWith("n-1");

    fireEvent.click(screen.getByRole("button", { name: /Event update/i }));
    expect(pushMock).toHaveBeenCalledWith("/settings");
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
});