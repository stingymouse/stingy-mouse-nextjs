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

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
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
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
}));

vi.mock("@/components/page/program/program-discussion-panel", () => ({
  ProgramDiscussionPanel: ({
    entityId,
    initialDiscussionCount,
  }: {
    entityId: string;
    initialDiscussionCount: number;
  }) => (
    <div data-testid="program-discussion-panel">
      discussion:{entityId}:{initialDiscussionCount}
    </div>
  ),
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stingy-mouse-api")>()),
  getEntityExperiences: vi.fn().mockResolvedValue(null),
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
  Modal: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  Tag: ({ children }: { children?: React.ReactNode }) => (
    <span>{children}</span>
  ),
  Tooltip: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

import ProgramDetailRoute from "@/app/(app-shell)/programs/[id]/page";
import { ProgramDetailPage } from "./program-detail-page";

describe("ProgramDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePathnameMock.mockReturnValue("/programs/prog-payboo");
  });

  it("renders program explanation, signup instructions, external link, and association toggle", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile: { pkey: "u-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/prog-payboo") {
        return {
          data: {
            pkey: "prog-payboo",
            entity_id: "site-bh",
            entity_type: "s",
            name: "B&H Payboo",
            type: "credit_card",
            description: "Instant sales tax savings on B&H orders.",
            benefit_type: "tax_exempt",
            signup_url: "https://www.bhphotovideo.com/credit-cards",
            signup_steps: "1. Apply online\n2. Select Payboo at checkout",
            image: "https://media.stingymouse.com/program-images/bh-payboo-credit-card.svg",
            offering_name: "B&H Photo",
            active: true,
            like_count: 7,
            comment_count: 3,
          },
        };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      return { data: {} };
    });

    render(<ProgramDetailPage programId="prog-payboo" />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "B&H Payboo" }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("Saves sales tax")).toBeInTheDocument();
    expect(screen.getByAltText("B&H Payboo")).toHaveAttribute(
      "src",
      "https://media.stingymouse.com/program-images/bh-payboo-credit-card.svg",
    );
    expect(
      screen.getByText("Instant sales tax savings on B&H orders."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Apply online/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Sign up at B&H Photo/i }),
    ).toHaveAttribute("href", "https://www.bhphotovideo.com/credit-cards");
    expect(
      screen.getByRole("link", { name: /Manage all programs in User Settings/i }),
    ).toHaveAttribute("href", "/user-panel#programs");
    expect(screen.getByRole("button", { name: /Request change/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Like/i })).toBeInTheDocument();
    expect(screen.getByTestId("program-discussion-panel")).toHaveTextContent(
      "discussion:prog-payboo:3",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Associate with my account/i }),
    );
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/join", {
        method: "POST",
        body: JSON.stringify({ program_id: "prog-payboo" }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith(
        "Associated program with your account.",
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Disassociate program/i }),
    );
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/program/leave", {
        method: "POST",
        body: JSON.stringify({ program_id: "prog-payboo" }),
      });
      expect(messageSuccessMock).toHaveBeenCalledWith(
        "Removed program from your account.",
      );
    });

    // Association mutation error displays toast
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("toggle failed"));
    fireEvent.click(
      screen.getByRole("button", { name: /Associate with my account/i }),
    );
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(
        "We couldn't update your program association.",
      );
    });
    consoleSpy.mockRestore();
  });

  it("renders percent_off, dollar_off, and info benefit copy, fallback signup steps, and signed-out CTA via route", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        pkey: "prog-5pct",
        entity_id: "brand-1",
        entity_type: "b",
        name: "Brand 5% Card",
        type: "membership",
        benefit_type: "percent_off",
        benefit_value: 5,
        offering_name: "Acme",
        active: true,
      },
    });

    const routeEl = await ProgramDetailRoute({
      params: Promise.resolve({ id: "prog-5pct" }),
    });
    const { unmount } = render(routeEl);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Brand 5% Card" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/automatically previews 5% off/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute(
      "href",
      "/brand-detail/brand-1",
    );
    expect(
      screen.getByRole("link", { name: /Sign in to associate/i }),
    ).toHaveAttribute("href", "/login?redirect=%2Fprograms%2Fprog-payboo");
    unmount();

    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        pkey: "prog-dollar",
        entity_id: "site-1",
        entity_type: "s",
        name: "$15 Cash Card",
        type: "other",
        benefit_type: "dollar_off",
        benefit_value: 15,
        signup_url: "https://example.com/enroll",
        active: true,
      },
    });
    const second = render(<ProgramDetailPage programId="prog-dollar" />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "$15 Cash Card" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/automatically deducts \$15/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Sign up for program/i }),
    ).toHaveAttribute("href", "https://example.com/enroll");
    second.unmount();

    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        pkey: "prog-info",
        entity_id: "",
        entity_type: "s",
        name: "VIP Club",
        type: "membership",
        benefit_type: "info",
        active: true,
      },
    });
    render(<ProgramDetailPage programId="prog-info" />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "VIP Club" }),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(/so you never miss your perks/i),
    ).toBeInTheDocument();
  });

  it("shows empty state when program is not found or load fails", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: null });

    const { unmount } = render(<ProgramDetailPage programId="missing" />);

    await waitFor(() => {
      expect(
        screen.getByText("We couldn't find that program."),
      ).toBeInTheDocument();
    });
    unmount();

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("offline"));
    render(<ProgramDetailPage programId="broken" />);
    await waitFor(() => {
      expect(
        screen.getByText("We couldn't find that program."),
      ).toBeInTheDocument();
    });
    consoleSpy.mockRestore();
  });

  it("shows staff edit link and publish/unpublish toggle for moderators and admins", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "admin-1" },
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/prog-payboo") {
        return {
          data: {
            pkey: "prog-payboo",
            entity_id: "site-bh",
            entity_type: "s",
            name: "B&H Payboo",
            type: "credit_card",
            benefit_type: "tax_exempt",
            offering_name: "B&H Photo",
            active: true,
          },
        };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      return { data: { ok: true } };
    });

    render(<ProgramDetailPage programId="prog-payboo" />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "B&H Payboo" }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("link", { name: "Edit program" }),
    ).toHaveAttribute("href", "/entity-create/program?edit=prog-payboo");

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/published/prog-payboo",
        {
          method: "PUT",
          body: JSON.stringify({ published: false }),
        },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Program unpublished.");
      expect(screen.getByText("Unpublished")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/published/prog-payboo",
        {
          method: "PUT",
          body: JSON.stringify({ published: true }),
        },
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Program published.");
    });
  });
});
