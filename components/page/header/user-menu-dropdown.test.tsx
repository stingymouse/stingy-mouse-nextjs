import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
  } & Record<string, unknown>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("antd", () => ({
  Dropdown: ({
    menu,
    children,
  }: {
    menu: {
      items: Array<{ key?: string; label?: React.ReactNode; type?: string }>;
      onClick?: (info: { key: string }) => void;
    };
    children?: React.ReactNode;
  }) => (
    <div>
      {children}
      <div data-testid="user-menu">
        {menu.items.map((item, index) =>
          item.type === "divider" ? (
            <hr key={`divider-${index}`} data-testid="menu-divider" />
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
  ),
}));

import { UserMenuDropdown } from "./user-menu-dropdown";

const MESSAGES = {
  openUserSettings: "Open user settings",
  openAdmin: "Admin",
  logOut: "Log out",
  openLogin: "Open login",
  login: "Login",
};

describe("UserMenuDropdown", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("renders the login link for signed-out visitors", () => {
    render(
      <UserMenuDropdown
        profile={null}
        profileIcon={null}
        profileName={null}
        loading={false}
        loginHref="/login?redirect=%2Fhome"
        messages={MESSAGES}
      />,
    );

    const link = screen.getByRole("link", { name: /open login/i });
    expect(link.getAttribute("href")).toBe("/login?redirect=%2Fhome");
    expect(screen.queryByTestId("user-menu")).toBeNull();
  });

  it("shows Settings and Log out but not Admin for regular members", () => {
    render(
      <UserMenuDropdown
        profile={{ pkey: "u-1", Permission: { type: "user" } }}
        profileIcon={null}
        profileName={null}
        loading={false}
        loginHref="/login"
        messages={MESSAGES}
      />,
    );

    expect(screen.getByTestId("menu-item-settings")).toBeTruthy();
    expect(screen.getByTestId("menu-item-logout")).toBeTruthy();
    expect(screen.getByTestId("menu-divider")).toBeTruthy();
    expect(screen.queryByTestId("menu-item-admin")).toBeNull();
  });

  it("shows the Admin item for moderators and navigates from the menu", () => {
    render(
      <UserMenuDropdown
        profile={{ pkey: "u-1", Permission: { type: "moderator" } }}
        profileIcon={null}
        profileName={null}
        loading={false}
        loginHref="/login"
        messages={MESSAGES}
      />,
    );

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
    render(
      <UserMenuDropdown
        profile={{ pkey: "u-1" }}
        profileIcon="https://example.com/avatar.png"
        profileName="Alice"
        loading={false}
        loginHref="/login"
        messages={MESSAGES}
      />,
    );

    const img = screen.getByAltText("Alice");
    expect(img.getAttribute("src")).toBe("https://example.com/avatar.png");
  });
});