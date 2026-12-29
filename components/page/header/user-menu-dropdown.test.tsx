import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const {
  pushMock,
  onThemeChangeMock,
  onLocaleChangeMock,
  capturedMenuMock,
  capturedTriggerMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  onThemeChangeMock: vi.fn(),
  onLocaleChangeMock: vi.fn(),
  capturedMenuMock: vi.fn(),
  capturedTriggerMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

type MockMenuItem = {
  key?: string;
  label?: React.ReactNode;
  type?: string;
  children?: Array<{ key?: string; label?: React.ReactNode }>;
};

vi.mock("antd", () => ({
  Dropdown: ({
    menu,
    trigger,
    children,
  }: {
    menu: {
      items: MockMenuItem[];
      onClick?: (info: { key: string }) => void;
      selectedKeys?: string[];
    };
    trigger?: string[];
    children?: React.ReactNode;
  }) => {
    capturedMenuMock(menu);
    capturedTriggerMock(trigger);
    return (
    <div>
      {children}
      <div data-testid="user-menu">
        {menu.items.map((item, index) =>
          item.type === "divider" ? (
            <hr key={`divider-${index}`} data-testid="menu-divider" />
          ) : item.children ? (
            <div key={item.key} data-testid={`menu-group-${item.key}`}>
              <span>{item.label}</span>
              {item.children.map((child) => (
                <button
                  key={child.key}
                  type="button"
                  data-testid={`menu-item-${child.key}`}
                  onClick={() => menu.onClick?.({ key: child.key ?? "" })}
                >
                  {child.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              key={item.key ?? `item-${index}`}
              type="button"
              data-testid={`menu-item-${item.key}`}
              onClick={() => menu.onClick?.({ key: item.key ?? "" })}
            >
              {item.label}
            </button>
          ),
        )}
      </div>
    </div>
    );
  },
}));

import { UserMenuDropdown } from "./user-menu-dropdown";

const MESSAGES = {
  openUserSettings: "Open user settings",
  openAdmin: "Admin",
  logOut: "Log out",
  openLogin: "Open login",
  login: "Login",
  themeLabel: "Theme",
  languageLabel: "Language",
};

const THEME_OPTIONS = [
  { key: "light" as const, label: "Light" },
  { key: "dark" as const, label: "Dark" },
  { key: "system" as const, label: "System" },
];

const LOCALES = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

function renderMenu(overrides: Partial<React.ComponentProps<typeof UserMenuDropdown>> = {}) {
  return render(
    <UserMenuDropdown
      profile={null}
      profileIcon={null}
      profileName={null}
      loading={false}
      loginHref="/login?redirect=%2Fhome"
      messages={MESSAGES}
      themePreference="system"
      themeOptions={THEME_OPTIONS}
      onThemeChange={onThemeChangeMock}
      locale="en"
      locales={LOCALES}
      onLocaleChange={onLocaleChangeMock}
      {...overrides}
    />,
  );
}

describe("UserMenuDropdown", () => {
  beforeEach(() => {
    pushMock.mockClear();
    onThemeChangeMock.mockClear();
    onLocaleChangeMock.mockClear();
  });

  it("makes the guest icon a login link with theme and language only", () => {
    capturedTriggerMock.mockClear();
    renderMenu();

    // The guest trigger is a link that navigates straight to the login page.
    const triggerLink = screen.getByRole("link", { name: "Open login" });
    expect(triggerLink.getAttribute("href")).toBe("/login?redirect=%2Fhome");

    // The dropdown appears on hover for guests, not on click.
    expect(capturedTriggerMock).toHaveBeenLastCalledWith(["hover"]);

    // No Login menu item — the icon itself is the login entry point.
    expect(screen.queryByTestId("menu-item-login")).toBeNull();
    expect(screen.getByTestId("user-menu")).toBeTruthy();
    expect(screen.getByTestId("menu-group-theme-group")).toBeTruthy();
    expect(screen.getByTestId("menu-group-language-group")).toBeTruthy();
    expect(screen.queryByTestId("menu-item-settings")).toBeNull();
  });

  it("routes theme and language selections through the callbacks", () => {
    renderMenu();

    fireEvent.click(screen.getByTestId("menu-item-theme:dark"));
    expect(onThemeChangeMock).toHaveBeenCalledWith("dark");

    fireEvent.click(screen.getByTestId("menu-item-locale:es"));
    expect(onLocaleChangeMock).toHaveBeenCalledWith("es");
  });

  it("marks the active theme and locale with a check indicator", () => {
    renderMenu({ themePreference: "dark", locale: "es" });

    const darkButton = screen.getByTestId("menu-item-theme:dark");
    const esButton = screen.getByTestId("menu-item-locale:es");
    expect(darkButton.querySelector(".anticon-check")).toBeTruthy();
    expect(esButton.querySelector(".anticon-check")).toBeTruthy();

    // Non-active options stay unmarked.
    expect(
      screen.getByTestId("menu-item-theme:light").querySelector(".anticon-check"),
    ).toBeNull();
    expect(
      screen.getByTestId("menu-item-locale:en").querySelector(".anticon-check"),
    ).toBeNull();
  });

  it("never passes selectedKeys so antd cannot add a second indicator", () => {
    capturedMenuMock.mockClear();
    renderMenu({ themePreference: "dark", locale: "es" });

    expect(capturedMenuMock).toHaveBeenCalled();
    for (const call of capturedMenuMock.mock.calls) {
      const menu = call[0] as { selectedKeys?: string[] };
      expect(menu.selectedKeys).toBeUndefined();
    }
  });

  it("shows Notifications, User Panel, and Log out on hover or click but not Admin for regular members", () => {
    capturedTriggerMock.mockClear();
    renderMenu({
      profile: { pkey: "u-1", Permission: { type: "user" } },
      unreadNotificationsCount: 3,
    });

    expect(capturedTriggerMock).toHaveBeenLastCalledWith(["hover", "click"]);
    const notificationsItem = screen.getByTestId("menu-item-notifications");
    expect(notificationsItem.textContent).toContain("Notifications");
    expect(notificationsItem.textContent).toContain("3");
    fireEvent.click(notificationsItem);
    expect(pushMock).toHaveBeenCalledWith("/notifications");
    expect(screen.getByTestId("menu-item-settings")).toBeTruthy();
    expect(screen.getByTestId("menu-item-logout")).toBeTruthy();
    expect(screen.getAllByTestId("menu-divider").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByTestId("menu-item-admin")).toBeNull();
    expect(screen.queryByTestId("menu-item-login")).toBeNull();
  });

  it("shows the Admin item for moderators and navigates from the menu", () => {
    renderMenu({ profile: { pkey: "u-1", Permission: { type: "moderator" } } });

    const adminItem = screen.getByTestId("menu-item-admin");
    expect(adminItem.textContent).toBe("Admin");

    fireEvent.click(adminItem);
    expect(pushMock).toHaveBeenCalledWith("/admin-panel");

    fireEvent.click(screen.getByTestId("menu-item-settings"));
    expect(pushMock).toHaveBeenCalledWith("/user-panel");

    fireEvent.click(screen.getByTestId("menu-item-logout"));
    expect(pushMock).toHaveBeenCalledWith("/logout");
  });

  it("renders the profile avatar image when an icon is present", () => {
    renderMenu({
      profile: { pkey: "u-1" },
      profileIcon: "https://example.com/avatar.png",
      profileName: "Alice",
    });

    const img = screen.getByAltText("Alice");
    expect(img.getAttribute("src")).toBe("https://example.com/avatar.png");
  });
});