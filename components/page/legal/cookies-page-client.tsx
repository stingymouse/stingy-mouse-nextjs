"use client";

import { PolicyShell } from "@/components/page/shared/policy-shell";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

export function CookiesPageClient() {
  const { locale } = useLocale();
  const messages = getAppMessages(locale).cookies;

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <h2>{messages.whatCookiesAreTitle}</h2>
      <p>{messages.whatCookiesAreBody}</p>

      <h2>{messages.howWeUseCookiesTitle}</h2>
      <div className="policy-grid md:grid-cols-3">
        {messages.groups.map((group) => (
          <div key={group.title} className="policy-card">
            <p className="policy-kicker">{group.title}</p>
            <p>{group.description}</p>
          </div>
        ))}
      </div>

      <h2>{messages.yourChoicesTitle}</h2>
      <p>{messages.yourChoicesBody}</p>
      <ul>
        {messages.yourChoicesList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.relatedTitle}</h2>
      <p>{messages.relatedBody}</p>
    </PolicyShell>
  );
}
