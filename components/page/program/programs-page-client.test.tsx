import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  usePathnameMock,
  fetchBackendWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  usePathnameMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) => {
    if (!payload || typeof payload !== "object" || !("data" in payload)) {
      return null;
    }
    return (payload as { data?: unknown }).data ?? null;
  },
}));

vi.mock("antd", () => ({
  App: {
    useApp: () => ({
      message: {
        success: messageSuccessMock,
        error: messageErrorMock,
      },
    }),
  },
  Button: ({
    children,
    onClick,
    loading,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
    loading?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={loading}>
      {children}
    </button>
  ),
  Empty: ({ description }: { description?: React.ReactNode }) => (
    <div>{description}</div>
  ),
  Tag: ({ children }: { children?: React.ReactNode }) => (
    <span>{children}</span>
  ),
  Tooltip: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  message: {
    success: messageSuccessMock,
    error: messageErrorMock,
  },
}));

import { ProgramsPageClient } from "./programs-page-client";

function programFixture(overrides: Record<string, unknown> = {}) {
  return {
    pkey: "p-1",
    name: "Tax Pay Card",
    type: "credit_card",
    description: "Pays the sales tax with the store card.",
    entity_id: "site-1",
    entity_type: "s",
    offering_name: "BHPhoto",
    image: "https://media.stingymouse.com/program-images/bh-payboo-credit-card.svg",
    active: true,
    like_count: 5,
    comment_count: 2,
    ...overrides,
  };
}

describe("ProgramsPageClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePathnameMock.mockReturnValue("/programs");
  });

  it("lists programs, joins, and leaves on toggle", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            programFixture(),
            programFixture({
              pkey: "p-2",
              name: "Warehouse Club",
              type: "membership",
              entity_id: "brand-1",
              entity_type: "b",
              offering_name: "Best Buy",
            }),
          ],
        };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      return { data: {} };
    });

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
      expect(screen.getByText("Warehouse Club")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Credit card").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Membership").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: "BHPhoto" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByRole("link", { name: "Best Buy" })).toHaveAttribute(
      "href",
      "/brand-detail/brand-1",
    );
    expect(screen.queryByRole("link", { name: /Guide & details/i })).not.toBeInTheDocument();
    expect(screen.getAllByText("5").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByAltText("Tax Pay Card")).toHaveAttribute(
      "src",
      "https://media.stingymouse.com/program-images/bh-payboo-credit-card.svg",
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Join" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/join", {
        method: "POST",
        body: JSON.stringify({ program_id: "p-1" }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Joined the program.");
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Leave" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/leave", {
        method: "POST",
        body: JSON.stringify({ program_id: "p-1" }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith("Left the program.");
    });
  });

  it("filters to joined programs under My programs", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            programFixture(),
            programFixture({
              pkey: "p-2",
              name: "Warehouse Club",
              type: "membership",
              entity_id: "brand-1",
              entity_type: "b",
              offering_name: "Best Buy",
            }),
          ],
        };
      }
      if (path === "/program/mine") {
        return { data: [programFixture({ pkey: "p-2" })] };
      }
      return { data: {} };
    });

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("My programs (1)")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Leave" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /My programs \(1\)/ }),
    );
    await waitFor(() => {
      expect(screen.queryByText("Tax Pay Card")).not.toBeInTheDocument();
      expect(screen.getByText("Warehouse Club")).toBeInTheDocument();
    });
  });

  it("shows a sign-in link instead of join buttons when signed out", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return { data: [programFixture()] };
      }
      return { data: {} };
    });

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Join" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Join" }),
    ).toHaveAttribute("href", "/login?redirect=%2Fprograms");
    expect(
      screen.queryByRole("button", { name: /My programs/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state when there are no programs", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    fetchBackendWithAuthMock.mockImplementation(async () => ({ data: [] }));

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(
        screen.getByText("No programs available right now."),
      ).toBeInTheDocument();
    });
  });

  it("survives a failed load and shows the empty state", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValue(new Error("offline"));

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(
        screen.getByText("No programs available right now."),
      ).toBeInTheDocument();
    });
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("shows an error toast when joining fails", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1" },
      loading: false,
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return { data: [programFixture()] };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      throw new Error("join failed");
    });

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Join" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(
        "We couldn't update your program.",
      );
    });
    consoleSpy.mockRestore();
  });

  it("filters programs by type and search query, and renders benefit badge, signup steps, and external signup link", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            programFixture({
              benefit_type: "tax_exempt",
              signup_url: "https://www.bhphotovideo.com/credit-cards",
              signup_steps:
                "Apply online at [B&H Payboo](https://www.bhphotovideo.com/credit-cards) and choose Payboo at checkout.",
            }),
            programFixture({
              pkey: "p-2",
              name: "Warehouse Club",
              type: "membership",
              benefit_type: "percent_off",
              benefit_value: 5,
              entity_id: "brand-1",
              entity_type: "b",
              offering_name: "Best Buy",
            }),
          ],
        };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      return { data: {} };
    });

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
      expect(screen.getByText("Warehouse Club")).toBeInTheDocument();
    });

    expect(screen.getByText("Saves sales tax")).toBeInTheDocument();
    expect(screen.getByText("5% off")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Apply online at B&H Payboo and choose Payboo at checkout.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "https://www.bhphotovideo.com/credit-cards",
    );

    // Filter by Membership type
    fireEvent.click(screen.getByRole("button", { name: "Membership" }));
    expect(screen.queryByText("Tax Pay Card")).not.toBeInTheDocument();
    expect(screen.getByText("Warehouse Club")).toBeInTheDocument();

    // Reset to All types and filter by search query
    fireEvent.click(screen.getByRole("button", { name: "All types" }));
    fireEvent.change(screen.getByLabelText("Search programs or stores"), {
      target: { value: "payboo" },
    });
    expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
    expect(screen.queryByText("Warehouse Club")).not.toBeInTheDocument();
  });

  it("allows admins and moderators to show unpublished programs, toggle publish status, and open edit links", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "mod-1" },
      profile: { pkey: "mod-1", Permission: { type: "moderator" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(
      async (path: string, init?: RequestInit) => {
        if (path === "/program/list") {
          const body = JSON.parse(String(init?.body ?? "{}")) as {
            active_only?: boolean;
          };
          return {
            data: body.active_only
              ? [programFixture({ pkey: "p-1", name: "Tax Pay Card", active: true })]
              : [
                  programFixture({ pkey: "p-1", name: "Tax Pay Card", active: true }),
                  programFixture({
                    pkey: "p-hidden",
                    name: "Draft Card",
                    active: false,
                  }),
                ],
          };
        }
        if (path === "/program/mine") {
          return { data: [] };
        }
        return { data: { ok: true } };
      },
    );

    render(<ProgramsPageClient />);

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: "Manage programs" }),
    ).toHaveAttribute("href", "/entity-create/program");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/entity-create/program?edit=p-1",
    );

    fireEvent.click(screen.getByRole("button", { name: "Show unpublished" }));
    await waitFor(() => {
      expect(screen.getByText("Draft Card")).toBeInTheDocument();
      expect(screen.getByText("Unpublished")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/published/p-hidden",
        {
          method: "PUT",
          body: JSON.stringify({ published: true }),
        },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Program published.");
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Unpublish" })[0]);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/published/p-1",
        {
          method: "PUT",
          body: JSON.stringify({ published: false }),
        },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Program unpublished.");
    });
  });
});