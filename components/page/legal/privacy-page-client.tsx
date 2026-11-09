"use client";

import { PolicyHtml } from "@/components/page/shared/policy-html";
import { PolicyShell } from "@/components/page/shared/policy-shell";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";

type PrivacyPageClientProps = {
  html: string;
  htmlByLocale?: Partial<Record<SupportedLocale, string>>;
};

export function PrivacyPageClient({ html, htmlByLocale }: PrivacyPageClientProps) {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).privacy;
  const resolvedHtml = htmlByLocale?.[locale] ?? html;

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <PolicyHtml html={resolvedHtml} />
    </PolicyShell>
  );
}
