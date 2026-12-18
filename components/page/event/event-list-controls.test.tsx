import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { EventCreateAction } from "./event-list-controls";

describe("EventCreateAction", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
  });

  it("renders nothing for guests", () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    const { container } = render(<EventCreateAction />);

    expect(container.innerHTML).toBe("");
  });

  it("stays hidden while auth is still loading", () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: true });
    const { container } = render(<EventCreateAction />);

    expect(container.innerHTML).toBe("");
  });

  it("shows the request link for signed-in members", () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u1" },
      profile: { pkey: "u1", Permission: { type: "member" } },
      loading: false,
    });
    render(<EventCreateAction />);

    const link = screen.getByRole("link", { name: "Submit Event Request" });
    expect(link.getAttribute("href")).toBe("/entity-create/event");
  });

  it("shows the create link for moderators", () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u1" },
      profile: { pkey: "u1", Permission: { type: "moderator" } },
      loading: false,
    });
    render(<EventCreateAction />);

    const link = screen.getByRole("link", { name: "Create event" });
    expect(link.getAttribute("href")).toBe("/entity-create/event");
  });
});