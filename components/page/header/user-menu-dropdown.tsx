"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Dropdown, type MenuProps } from "antd";
import { CheckOutlined, UserOutlined } from "@ant-design/icons";

import { EntityImage } from "@/components/page/shared/entity-image";
import { canModerateEntities } from "@/lib/entity-management";
import { cn } from "@/lib/utils";

type UserMenuDropdownMessages = {
  openUserSettings: string;
  openAdmin: string;
  logOut: string;
  openLogin: string;
  login: string;
  themeLabel: string;
  languageLabel: string;
};

type ThemeOption = {
  key: "light" | "dark" | "system";
  label: string;
};

type LocaleOption = {
  value: string;
  label: string;
};

type UserMenuDropdownProps = {
  profile: Record<string, unknown> | null;
  profileIcon: string | null;
  profileName: string | null;
  loading: boolean;
  loginHref: string;
  messages: UserMenuDropdownMessages;
  themePreference: string;
  themeOptions: ThemeOption[];
  onThemeChange: (key: ThemeOption["key"]) => void;
  locale: string;
  locales: LocaleOption[];
  onLocaleChange: (value: string) => void;
};

/**
 * Profile control in the top-right of the header. One dropdown serves every
 * visitor: signed-out users get Login, everyone gets the Theme and Language
 * submenus (they used to be standalone header buttons), and signed-in users
 * additionally get User Panel, Admin (moderators/admins only), and Log out.
 */
export function UserMenuDropdown({
  profile,
  profileIcon,
  profileName,
  loginHref,
  messages,
  themePreference,
  themeOptions,
  onThemeChange,
  locale,
  locales,
  onLocaleChange,
}: UserMenuDropdownProps) {
  const router = useRouter();

  const menuItems: MenuProps["items"] = profile
    ? [
        { key: "settings", label: messages.openUserSettings },
        ...(canModerateEntities(profile)
          ? [{ key: "admin", label: messages.openAdmin }]
          : []),
        { type: "divider" as const },
      ]
    : [{ key: "login", label: messages.login }];

  // Both submenus mark the active option through this explicit treatment so
  // theme and language always show exactly one consistent indicator.
  const renderChoiceLabel = (
    label: string,
    active: boolean,
  ) => (
    <span
      className={cn(
        "flex w-full items-center justify-between gap-4 text-sm",
        active ? "font-semibold text-[var(--sm-link)]" : undefined,
      )}
    >
      <span>{label}</span>
      {active ? <CheckOutlined aria-hidden="true" className="text-[10px]" /> : null}
    </span>
  );

  menuItems.push(
    {
      key: "theme-group",
      label: messages.themeLabel,
      children: themeOptions.map((option) => ({
        key: `theme:${option.key}`,
        label: renderChoiceLabel(option.label, option.key === themePreference),
      })),
    },
    {
      key: "language-group",
      label: messages.languageLabel,
      children: locales.map((entry) => ({
        key: `locale:${entry.value}`,
        label: renderChoiceLabel(entry.label, entry.value === locale),
      })),
    },
  );

  if (profile) {
    menuItems.push(
      { type: "divider" as const },
      { key: "logout", label: messages.logOut },
    );
  }

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "settings") {
      router.push("/user-panel");
    } else if (key === "admin") {
      router.push("/admin-panel");
    } else if (key === "logout") {
      router.push("/logout");
    } else if (key === "login") {
      router.push(loginHref);
    } else if (key.startsWith("theme:")) {
      onThemeChange(key.slice("theme:".length) as ThemeOption["key"]);
    } else if (key.startsWith("locale:")) {
      onLocaleChange(key.slice("locale:".length));
    }
  };

  return (
    <Dropdown
      menu={{
        items: menuItems,
        onClick: handleMenuClick,
        // No selectedKeys: the active-option styling lives in renderChoiceLabel
        // (bold + check) for BOTH submenus. Passing selectedKeys made antd draw
        // its own checkbox for theme items while the locale keys never matched,
        // leaving the two submenus with inconsistent indicators.
      }}
      trigger={["click"]}
      placement="bottomRight"
    >
      <button
        type="button"
        aria-label={profile ? messages.openUserSettings : messages.openLogin}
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