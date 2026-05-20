"use client";

import { PolicyHtml } from "@/components/page/shared/policy-html";
import { PolicyShell } from "@/components/page/shared/policy-shell";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

type PrivacyPageClientProps = {
  html: string;
};

export function PrivacyPageClient({ html }: PrivacyPageClientProps) {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).privacy;

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <PolicyHtml html={html} />
    </PolicyShell>
  );
}
