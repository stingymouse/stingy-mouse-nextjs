import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(),
}));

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

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/news-list",
  useSearchParams: () => new URLSearchParams(),
  redirect: redirectMock,
}));

vi.mock("@/i18n/get-request-locale", () => ({
  getRequestLocale: vi.fn(async () => "en" as const),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    profileError: false,
    loading: false,
    configured: false,
    refreshProfile: vi.fn(),
    signin: vi.fn(),
    signup: vi.fn(),
    signinWithProvider: vi.fn(),
    signout: vi.fn(async () => {}),
    sendPasswordReset: vi.fn(),
    resendVerification: vi.fn(),
  }),
}));

import AntdProvider from "@/components/providers/antd-provider";
import GlobalFooter from "@/components/page/footer";
import GlobalHeader from "@/components/page/header";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import AdminPage from "@/app/(app-shell)/admin-panel/[[...slug]]/page";
import EntityCreatePage from "@/app/(app-shell)/entity-create/[[...slug]]/page";
import ItemSavePage from "@/app/(app-shell)/item-save/[[...slug]]/page";
import LoginPage from "@/app/(app-shell)/login/page";
import LogoutPage from "@/app/(app-shell)/logout/page";
import NewsSavePage from "@/app/(app-shell)/news-save/[[...slug]]/page";
import RequestPage from "@/app/(app-shell)/request/[[...slug]]/page";
import SettingsPage from "@/app/(app-shell)/user-panel/[[...slug]]/page";
import VerifyEmailNoticePage from "@/app/(app-shell)/verify-email-notice/page";
import VerifyPage from "@/app/(app-shell)/verify/page";
import GlobalRouteError from "@/app/error";
import NotFound from "@/app/not-found";
import RootRedirectPage from "@/app/page";

function renderWithShell(ui: React.ReactElement) {
  return render(
    <ThemeProvider initialPreference="light" initialResolved="light">
      <LocaleProvider initialLocale="en">
        <AntdProvider>{ui}</AntdProvider>
      </LocaleProvider>
    </ThemeProvider>,
  );
}

describe("Account, creator, shell, and system pages", () => {
  it("redirects / to /home", () => {
    redirectMock.mockReset();
    RootRedirectPage();
    expect(redirectMock).toHaveBeenCalledWith("/home");
  });

  it("renders /login page", () => {
    renderWithShell(<LoginPage />);
    expect(
      screen.getByRole("heading", { name: /sign in to your account/i }),
    ).toBeInTheDocument();
  });

  it("renders /logout page", () => {
    renderWithShell(<LogoutPage />);
    expect(screen.getByRole("heading", { name: /signing you out/i })).toBeInTheDocument();
  });

  it("renders /verify page", () => {
    renderWithShell(<VerifyPage />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /verify-email-notice page", () => {
    renderWithShell(<VerifyEmailNoticePage />);
    expect(screen.getByRole("heading", { name: /check your email/i })).toBeInTheDocument();
  });

  it("renders /settings page", async () => {
    renderWithShell(
      await SettingsPage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /entity-create page", async () => {
    renderWithShell(
      await EntityCreatePage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /news-save page", async () => {
    renderWithShell(
      await NewsSavePage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /item-save page", async () => {
    renderWithShell(
      await ItemSavePage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /request page", async () => {
    renderWithShell(
      await RequestPage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /admin page", async () => {
    renderWithShell(
      await AdminPage({ params: Promise.resolve({ slug: [] }) }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders 404 not-found page", async () => {
    renderWithShell(await NotFound());
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders global error boundary and invokes reset on retry", () => {
    const reset = vi.fn();
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderWithShell(<GlobalRouteError error={new Error("Boom")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });

  it("renders GlobalHeader with theme and language submenus in the user dropdown", async () => {
    renderWithShell(<GlobalHeader />);
    // Guest trigger is a link (click navigates to login); the dropdown opens
    // on hover now.
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Open login" }));
    // Submenu titles carry a caret icon, so their accessible name is
    // "Theme right"/"Language right" — match loosely. Submenus expand on
    // hover in antd popup menus, so use mouseEnter like a desktop pointer.
    const themeTrigger = await screen.findByRole("menuitem", { name: /Theme/ });
    fireEvent.mouseEnter(themeTrigger);
    await screen.findByRole("menuitem", { name: "Light" });
    expect(screen.getByRole("menuitem", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "System" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");

    fireEvent.mouseEnter(screen.getByRole("link", { name: "Open login" }));
    const languageTrigger = await screen.findByRole("menuitem", { name: /Language/ });
    fireEvent.mouseEnter(languageTrigger);
    expect(await screen.findByRole("menuitem", { name: "English" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Español" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "繁體中文" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "简体中文" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "日本語" })).toBeInTheDocument();
  });

  it("renders GlobalFooter without the theme and language switchers", () => {
    renderWithShell(<GlobalFooter />);

    // The switchers moved into the header user dropdown; the footer keeps
    // only the version indicator and copyright.
    expect(screen.queryByRole("button", { name: /switch language/i })).toBeNull();
    expect(screen.queryByRole("button", { name: "Light" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Dark" })).toBeNull();
    expect(screen.queryByRole("button", { name: "System" })).toBeNull();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
