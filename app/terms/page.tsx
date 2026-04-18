import { PolicyShell } from "@/components/page/shared/policy-shell";

export default function TermsPage() {
  return (
    <PolicyShell
      eyebrow="Policy"
      title="Terms of Use"
      description="The basic rules for using StingyMouse, contributing content, and interacting with features across the site."
      updatedAt="April 18, 2026"
    >
      <h2>Acceptance of These Terms</h2>
      <p>
        By accessing or using StingyMouse, you agree to use the site in a lawful
        and respectful way. If you do not agree with these terms, you should not
        use the service.
      </p>

      <h2>Using the Service</h2>
      <div className="policy-grid md:grid-cols-2">
        <div className="policy-card">
          <p className="policy-kicker">Accounts</p>
          <p>
            You are responsible for keeping your login information secure and for
            activity that happens under your account.
          </p>
        </div>
        <div className="policy-card">
          <p className="policy-kicker">Eligibility</p>
          <p>
            You should only use the service if you can legally enter into these
            terms and comply with applicable laws.
          </p>
        </div>
      </div>

      <h2>User Content</h2>
      <p>
        If you submit comments, ratings, requests, reviews, or other content,
        you keep ownership of your material, but you give StingyMouse permission
        to display, host, and distribute that content as needed to operate the
        service.
      </p>
      <ul>
        <li>Do not post unlawful, defamatory, abusive, or misleading content.</li>
        <li>Do not impersonate another person or misrepresent affiliations.</li>
        <li>Do not upload content that violates another party&apos;s rights.</li>
      </ul>

      <h2>Prohibited Conduct</h2>
      <p>You agree not to misuse the site or interfere with other users.</p>
      <ul>
        <li>Attempting unauthorized access to accounts, systems, or data.</li>
        <li>Automating scraping or excessive requests that degrade the service.</li>
        <li>Posting spam, malware, fraudulent offers, or harmful links.</li>
      </ul>

      <h2>Availability and Changes</h2>
      <p>
        StingyMouse may update, suspend, or remove parts of the site at any
        time. We may also revise these terms as the product evolves.
      </p>

      <h2>Disclaimer</h2>
      <p>
        The service is provided on an &quot;as is&quot; and &quot;as available&quot;
        basis. We do not guarantee uninterrupted access, complete accuracy, or
        fitness for any specific purpose.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        To the fullest extent permitted by law, StingyMouse is not liable for
        indirect, incidental, consequential, or special damages arising from
        your use of the service.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms can be directed through the contact options
        available on the site.
      </p>
    </PolicyShell>
  );
}
