import { beforeEach, describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/components/page/settings/settings-page-client", () => ({
  SettingsPageClient: () => null,
}));

import SettingsPage from "./page";

describe("User Panel route redirects for moved tabs", () => {
  beforeEach(() => {
    redirectMock.mockClear();
  });

  it("redirects legacy activity and watchlist tabs to personalized /home", async () => {
    await expect(
      SettingsPage({ params: Promise.resolve({ slug: ["stats"] }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/home#activity-history");

    await expect(
      SettingsPage({ params: Promise.resolve({ slug: ["news"] }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/home?section=conversations&tab=liked#conversations");

    await expect(
      SettingsPage({ params: Promise.resolve({ slug: ["brand"] }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/home?section=watchlists&tab=brand#watchlists");

    await expect(
      SettingsPage({ params: Promise.resolve({ slug: ["site"] }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/home?section=watchlists&tab=site#watchlists");

    await expect(
      SettingsPage({ params: Promise.resolve({ slug: ["item"] }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/home?section=watchlists&tab=item#watchlists");

    await expect(
      SettingsPage({
        params: Promise.resolve({ slug: ["item", "item-123", "notification"] }),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/home?item=item-123");
  });

  it("renders SettingsPageClient defaulting to message tab for /user-panel", async () => {
    const element = await SettingsPage({ params: Promise.resolve({}) });
    expect(element.props.initialTab).toBe("message");
  });
});
