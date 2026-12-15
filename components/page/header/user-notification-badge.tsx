"use client";

import { BellOutlined } from "@ant-design/icons";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { useNotifications } from "@/lib/notifications";

type Props = {
  enabled: boolean;
};

export function UserNotificationBadge({ enabled }: Props) {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).notifications;
  const { unreadCount } = useNotifications(enabled);

  if (!enabled || unreadCount === 0) {
    return null;
  }

  return (
    <span
      data-testid="user-notification-badge"
      aria-label={messages.badge.replace("{count}", String(unreadCount))}
      title={messages.badge.replace("{count}", String(unreadCount))}
      className="pointer-events-none absolute -right-1.5 -top-1.5 z-10 inline-flex h-[18px] min-w-[18px] items-center justify-center gap-0.5 rounded-full border border-white/80 bg-[var(--sm-brand-600)] px-1 text-[10px] font-bold leading-none text-white shadow-sm"
    >
      <BellOutlined aria-hidden="true" className="text-[8px]" />
      {unreadCount > 9 ? "9+" : unreadCount}
    </span>
  );
}