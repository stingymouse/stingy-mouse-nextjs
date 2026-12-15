import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { useNotificationsMock } = vi.hoisted(() => ({
  useNotificationsMock: vi.fn(),
}));

vi.mock("@/lib/notifications", () => ({
  useNotifications: (enabled: boolean) => useNotificationsMock(enabled),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { UserNotificationBadge } from "@/components/page/header/user-notification-badge";

describe("UserNotificationBadge", () => {
  it("shows the unread count when enabled", () => {
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 3,
      loaded: true,
    });

    render(<UserNotificationBadge enabled />);

    const badge = screen.getByTestId("user-notification-badge");
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveAttribute("aria-label", "3 new notifications");
    expect(useNotificationsMock).toHaveBeenCalledWith(true);
  });

  it("caps the displayed count at 9+", () => {
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 12,
      loaded: true,
    });

    render(<UserNotificationBadge enabled />);

    expect(screen.getByTestId("user-notification-badge")).toHaveTextContent("9+");
  });

  it("renders nothing when disabled or when there are no unread notifications", () => {
    useNotificationsMock.mockReturnValue({
      notifications: [],
      unreadCount: 0,
      loaded: true,
    });

    const { rerender } = render(<UserNotificationBadge enabled />);
    expect(screen.queryByTestId("user-notification-badge")).toBeNull();

    useNotificationsMock.mockReturnValue({
      notifications: [{}],
      unreadCount: 2,
      loaded: true,
    });
    rerender(<UserNotificationBadge enabled={false} />);
    expect(screen.queryByTestId("user-notification-badge")).toBeNull();
  });
});