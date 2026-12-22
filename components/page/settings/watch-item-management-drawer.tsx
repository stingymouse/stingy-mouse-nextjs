"use client";

import { Drawer } from "antd";

import { WatchItemManagementPanel } from "@/components/page/settings/watch-item-management-panel";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { type EntityRecord, resolveEntityId } from "@/lib/stingy-mouse-api";

function formatDate(
  value: unknown,
  locale: SupportedLocale,
  options?: Intl.DateTimeFormatOptions,
) {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(
    getIntlLocale(locale),
    options ?? {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  ).format(date);
}

export function WatchItemManagementDrawer({
  open,
  item,
  locale,
  onClose,
  onUnwatched,
}: {
  open: boolean;
  item: EntityRecord | null;
  locale: SupportedLocale;
  onClose: () => void;
  onUnwatched?: () => void;
}) {
  const settingsMessages = getCommonMessages(locale).settings;
  return (
    <Drawer
      open={open && Boolean(item)}
      placement="right"
      destroyOnHidden
      onClose={onClose}
      size={640}
      title={settingsMessages.watchList.watched}
    >
      {item ? (
        <WatchItemManagementPanel
          key={resolveEntityId(item)}
          item={item}
          itemId={resolveEntityId(item, "")}
          locale={locale}
          settingsMessages={settingsMessages}
          embeddedInDrawer
          formatDate={formatDate}
          onUnwatched={onUnwatched}
        />
      ) : null}
    </Drawer>
  );
}
