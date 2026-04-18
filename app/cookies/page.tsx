import { PolicyShell } from "@/components/page/shared/policy-shell";

const cookieGroups = [
  {
    title: "Essential Cookies",
    description:
      "Help core features work, such as sign-in state, security, and basic site functionality.",
  },
  {
    title: "Preference Cookies",
    description:
      "Remember choices like interface preferences so the site feels more consistent on return visits.",
  },
  {
    title: "Analytics Cookies",
    description:
      "May be used to understand traffic, usage patterns, and which parts of the site are most useful.",
  },
];

export default function CookiesPage() {
  return (
    <PolicyShell
      eyebrow="Policy"
      title="Cookies Policy"
      description="A simple explanation of how StingyMouse may use cookies and similar technologies to keep the site working and improve the experience."
      updatedAt="April 18, 2026"
    >
      <h2>What Cookies Are</h2>
      <p>
        Cookies are small text files stored on your device when you visit a
        website. They help websites remember information between visits and
        support functions like login state, preferences, and analytics.
      </p>

      <h2>How We Use Cookies</h2>
      <div className="policy-grid md:grid-cols-3">
        {cookieGroups.map((group) => (
          <div key={group.title} className="policy-card">
            <p className="policy-kicker">{group.title}</p>
            <p>{group.description}</p>
          </div>
        ))}
      </div>

      <h2>Your Choices</h2>
      <p>
        Most browsers let you review, block, or delete cookies. If you disable
        cookies, some features of the site may not work as expected.
      </p>
      <ul>
        <li>You can usually manage cookies in your browser settings.</li>
        <li>You can clear existing cookies that have already been stored.</li>
        <li>You can block future cookies, either generally or site-by-site.</li>
      </ul>

      <h2>Related Information</h2>
      <p>
        For broader details about how data may be collected, used, or retained,
        please also review the Privacy Policy.
      </p>
    </PolicyShell>
  );
}
