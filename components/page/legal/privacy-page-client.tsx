"use client";

import { PolicyShell } from "@/components/page/shared/policy-shell";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

export function PrivacyPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).privacy;

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <h2>{messages.collectionTitle}</h2>
      <p>{messages.collectionBody}</p>
      <ul>
        {messages.collectionList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.useTitle}</h2>
      <p>{messages.useBody}</p>
      <ul>
        {messages.useList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.sharingTitle}</h2>
      <p>{messages.sharingBody}</p>

      <h2>{messages.retentionTitle}</h2>
      <p>{messages.retentionBody}</p>

      <h2>{messages.rightsTitle}</h2>
      <p>{messages.rightsBody}</p>
      <ul>
        {messages.rightsList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.securityTitle}</h2>
      <p>{messages.securityBody}</p>

      <h2>{messages.childrenTitle}</h2>
      <p>{messages.childrenBody}</p>

      <h2>{messages.changesTitle}</h2>
      <p>{messages.changesBody}</p>

      <h2>{messages.contactTitle}</h2>
      <p>{messages.contactBody}</p>
    </PolicyShell>
  );
}
