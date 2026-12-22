import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
    className,
  }: {
    alt?: string;
    src?: string;
    className?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/i18n/get-request-locale", () => ({
  getRequestLocale: vi.fn(async () => "en" as const),
}));

import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import AboutUsPage from "@/app/(static-shell)/about-us/page";
import AnalyticsPage from "@/app/(static-shell)/analytics/page";
import ContactPage from "@/app/(static-shell)/contact/page";
import CookiesPage from "@/app/(static-shell)/cookies/page";
import FaqPage from "@/app/(static-shell)/faq/page";
import MissionPage from "@/app/(static-shell)/mission/page";
import PrivacyPage from "@/app/(static-shell)/privacy/page";
import TermsPage from "@/app/(static-shell)/terms/page";
import ValuationPage from "@/app/(static-shell)/valuation/page";
import WatchPage from "@/app/(static-shell)/watch/page";

function renderWithShell(ui: React.ReactElement) {
  return render(
    <ThemeProvider initialPreference="light" initialResolved="light">
      <LocaleProvider initialLocale="en">{ui}</LocaleProvider>
    </ThemeProvider>,
  );
}

describe("Static shell pages", () => {
  it("renders /about-us page", async () => {
    renderWithShell(await AboutUsPage());
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /mission page", async () => {
    renderWithShell(await MissionPage());
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /contact page", () => {
    renderWithShell(<ContactPage />);
    expect(screen.getByRole("heading", { name: /contact us/i })).toBeInTheDocument();
  });

  it("renders /faq page", () => {
    renderWithShell(<FaqPage />);
    expect(
      screen.getByRole("heading", { name: /frequently asked questions/i }),
    ).toBeInTheDocument();
  });

  it("renders /watch page", () => {
    renderWithShell(<WatchPage />);
    expect(screen.getByRole("heading", { name: "Saved entities" })).toBeInTheDocument();
  });

  it("renders /valuation page", () => {
    renderWithShell(<ValuationPage />);
    expect(
      screen.getByRole("heading", { name: /commodity and deal valuation/i }),
    ).toBeInTheDocument();
  });

  it("renders /analytics page", () => {
    renderWithShell(<AnalyticsPage />);
    expect(
      screen.getByRole("heading", { name: /brand and site analytics/i }),
    ).toBeInTheDocument();
  });

  it("renders /privacy page", () => {
    renderWithShell(<PrivacyPage />);
    expect(screen.getByRole("heading", { name: /privacy policy/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /information we collect/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /your rights/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/My Company/i)).not.toBeInTheDocument();
  });

  it("renders /terms page", () => {
    renderWithShell(<TermsPage />);
    expect(screen.getByRole("heading", { name: /terms of use/i })).toBeInTheDocument();
  });

  it("renders /cookies page", () => {
    renderWithShell(<CookiesPage />);
    expect(screen.getByRole("heading", { name: /cookies policy/i })).toBeInTheDocument();
  });
});
