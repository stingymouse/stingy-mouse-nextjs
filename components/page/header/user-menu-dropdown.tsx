"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dropdown, type MenuProps } from "antd";
import { CheckOutlined, UserOutlined } from "@ant-design/icons";

import { EntityImage } from "@/components/page/shared/entity-image";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { canModerateEntities } from "@/lib/entity-management";
import { cn } from "@/lib/utils";

type UserMenuDropdownMessages = {
  openNotifications?: string;
  openUserSettings: string;
  openAdmin: string;
  logOut: string;
  openLogin: string;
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
  unreadNotificationsCount?: number;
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
 * visitor: signed-out users get Theme and Language submenus (their icon is a
 * link that navigates straight to the login page on click, with the dropdown
 * appearing on hover), and signed-in users additionally get User Panel, Admin
 * (moderators/admins only), and Log out. There is no Login menu item — for
 * guests the icon itself is the login entry point.
 */
export function UserMenuDropdown({
  profile,
  profileIcon,
  profileName,
  unreadNotificationsCount = 0,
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

  const notificationsLabel =
    messages.openNotifications ??
    getCommonMessages(locale as SupportedLocale).notifications.title;

  const menuItems: MenuProps["items"] = profile
    ? [
        {
          key: "notifications",
          label: (
            <span className="flex w-full items-center justify-between gap-4">
              <span>{notificationsLabel}</span>
              {unreadNotificationsCount > 0 ? (
                <span className="sm-numeral inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--sm-brand-600)] px-1.5 text-[10px] font-bold leading-none text-white">
                  {unreadNotificationsCount > 99
                    ? "99+"
                    : unreadNotificationsCount}
                </span>
              ) : null}
            </span>
          ),
        },
        { key: "settings", label: messages.openUserSettings },
        ...(canModerateEntities(profile)
          ? [{ key: "admin", label: messages.openAdmin }]
          : []),
        { type: "divider" as const },
      ]
    : [];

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
    if (key === "notifications") {
      router.push("/notifications");
    } else if (key === "settings") {
      router.push("/user-panel");
    } else if (key === "admin") {
      router.push("/admin-panel");
    } else if (key === "logout") {
      router.push("/logout");
    } else if (key.startsWith("theme:")) {
      onThemeChange(key.slice("theme:".length) as ThemeOption["key"]);
    } else if (key.startsWith("locale:")) {
      onLocaleChange(key.slice("locale:".length));
    }
  };

  // Shared trigger styling for both the signed-in button and the guest link.
  const triggerClassName = profileIcon
    ? "h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-0 transition hover:border-[var(--sm-border-strong)]"
    : "inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]";

  const renderTriggerContent = () =>
    profileIcon ? (
      <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-[var(--sm-radius-sm)]">
        <EntityImage
          src={profileIcon}
          alt={profileName ?? getCommonMessages(locale as SupportedLocale).ui.profileImageAlt}
          width={32}
          height={32}
          unoptimized
          className="h-full w-full object-cover"
          fallback={<UserOutlined aria-hidden="true" className="text-[12px]" />}
        />
      </span>
    ) : (
      <UserOutlined aria-hidden="true" className="text-[12px]" />
    );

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
      trigger={profile ? ["hover", "click"] : ["hover"]}
      placement="bottomRight"
    >
      {profile ? (
        <button
          type="button"
          aria-label={messages.openUserSettings}
          className={cn(
            triggerClassName,
            profileIcon
              ? undefined
              : "inline-flex items-center justify-center",
          )}
        >
          {renderTriggerContent()}
        </button>
      ) : (
        // Guest: the icon itself is the login entry point — clicking navigates
        // to the login page; the dropdown only appears on hover.
        <Link
          href={loginHref}
          aria-label={messages.openLogin}
          className={cn(
            triggerClassName,
            profileIcon
              ? undefined
              : "inline-flex items-center justify-center",
          )}
        >
          {renderTriggerContent()}
        </Link>
      )}
    </Dropdown>
  );
}