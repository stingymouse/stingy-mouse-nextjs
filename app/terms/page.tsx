import { PolicyShell } from "@/components/page/shared/policy-shell";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function TermsPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).terms;

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <h2>{messages.acceptanceTitle}</h2>
      <p>{messages.acceptanceBody}</p>

      <h2>{messages.usingServiceTitle}</h2>
      <div className="policy-grid md:grid-cols-2">
        <div className="policy-card">
          <p className="policy-kicker">{messages.accountTitle}</p>
          <p>{messages.accountBody}</p>
        </div>
        <div className="policy-card">
          <p className="policy-kicker">{messages.eligibilityTitle}</p>
          <p>{messages.eligibilityBody}</p>
        </div>
      </div>

      <h2>{messages.userContentTitle}</h2>
      <p>{messages.userContentBody}</p>
      <ul>
        {messages.userContentList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.prohibitedTitle}</h2>
      <p>{messages.prohibitedBody}</p>
      <ul>
        {messages.prohibitedList.map((entry) => (
          <li key={entry}>{entry}</li>
        ))}
      </ul>

      <h2>{messages.availabilityTitle}</h2>
      <p>{messages.availabilityBody}</p>

      <h2>{messages.disclaimerTitle}</h2>
      <p>{messages.disclaimerBody}</p>

      <h2>{messages.limitationTitle}</h2>
      <p>{messages.limitationBody}</p>

      <h2>{messages.contactTitle}</h2>
      <p>{messages.contactBody}</p>
    </PolicyShell>
  );
}
