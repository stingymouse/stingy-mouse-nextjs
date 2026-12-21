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
}));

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
            offering_name: "B&H Photo",
            active: true,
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
      expect(screen.getByText("B&H Payboo")).toBeInTheDocument();
    });

    expect(screen.getByText("Saves sales tax")).toBeInTheDocument();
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
  });

  it("shows empty state when program is not found", async () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: null });

    render(<ProgramDetailPage programId="missing" />);

    await waitFor(() => {
      expect(
        screen.getByText("We couldn't find that program."),
      ).toBeInTheDocument();
    });
  });
});
