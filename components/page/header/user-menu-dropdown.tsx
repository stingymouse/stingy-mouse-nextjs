"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Dropdown, type MenuProps } from "antd";
import { UserOutlined } from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EntityImage } from "@/components/page/shared/entity-image";
import { canModerateEntities } from "@/lib/entity-management";

type UserMenuDropdownMessages = {
  openUserSettings: string;
  openAdmin: string;
  logOut: string;
  openLogin: string;
  login: string;
};

type UserMenuDropdownProps = {
  profile: Record<string, unknown> | null;
  profileIcon: string | null;
  profileName: string | null;
  loading: boolean;
  loginHref: string;
  messages: UserMenuDropdownMessages;
};

/**
 * Profile control in the top-right of the header. Signed-out visitors keep
 * the plain login link; signed-in users get a dropdown with Settings, Admin
 * (moderators/admins only), and Log out — the admin workflow no longer lives
 * behind a toggle inside the personal settings panel.
 */
export function UserMenuDropdown({
  profile,
  profileIcon,
  profileName,
  loading,
  loginHref,
  messages,
}: UserMenuDropdownProps) {
  const router = useRouter();

  if (!profile) {
    return (
      <AppButtonLink
        href={loginHref}
        size="medium"
        icon={<UserOutlined aria-hidden="true" className="text-[12px]" />}
        className="h-9 px-3.5"
        aria-label={messages.openLogin}
      >
        {loading ? "..." : messages.login}
      </AppButtonLink>
    );
  }

  const menuItems: MenuProps["items"] = [
    { key: "settings", label: messages.openUserSettings },
    ...(canModerateEntities(profile)
      ? [{ key: "admin", label: messages.openAdmin }]
      : []),
    { type: "divider" as const },
    { key: "logout", label: messages.logOut },
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "settings") {
      router.push("/user-panel");
    } else if (key === "admin") {
      router.push("/admin-panel");
    } else if (key === "logout") {
      router.push("/logout");
    }
  };

  return (
    <Dropdown
      menu={{ items: menuItems, onClick: handleMenuClick }}
      trigger={["click"]}
      placement="bottomRight"
    >
      <button
        type="button"
        aria-label={messages.openUserSettings}
        className={
          profileIcon
            ? "h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0 transition hover:border-[var(--sm-border-strong)]"
            : "inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
        }
      >
        {profileIcon ? (
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)]">
            <EntityImage
              src={profileIcon}
              alt={profileName ?? "Profile image"}
              width={32}
              height={32}
              unoptimized
              className="h-full w-full object-cover"
              fallback={<UserOutlined aria-hidden="true" className="text-[12px]" />}
            />
          </span>
        ) : (
          <UserOutlined aria-hidden="true" className="text-[12px]" />
        )}
      </button>
    </Dropdown>
  );
}