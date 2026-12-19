import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock } = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) => {
    if (!payload || typeof payload !== "object" || !("data" in payload)) {
      return null;
    }
    return (payload as { data?: unknown }).data ?? null;
  },
}));

vi.mock("antd", () => ({
  Tag: ({ children }: { children?: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

import { EntityProgramsSection } from "./entity-programs-section";

describe("EntityProgramsSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when the entity has no active programs", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    const { container } = render(
      <EntityProgramsSection entityId="site-1" entityType="site" />,
    );

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/program/list",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("lists programs with type tags and descriptions", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "p-1",
          name: "Tax Pay Card",
          type: "credit_card",
          description: "Pays the sales tax.",
        },
        { pkey: "p-2", name: "Warehouse Club", type: "membership" },
      ],
    });

    render(
      <EntityProgramsSection entityId="brand-1" entityType="brand" />,
    );

    await waitFor(() => {
      expect(screen.getByText("Tax Pay Card")).toBeInTheDocument();
      expect(screen.getByText("Warehouse Club")).toBeInTheDocument();
    });
    expect(screen.getByText("credit card")).toBeInTheDocument();
    expect(screen.getByText("membership")).toBeInTheDocument();
    expect(screen.getByText("Pays the sales tax.")).toBeInTheDocument();
    expect(
      screen.getByTestId("entity-programs-section"),
    ).toBeInTheDocument();
  });

  it("stays hidden when the fetch fails", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValue(new Error("offline"));

    const { container } = render(
      <EntityProgramsSection entityId="site-1" entityType="site" />,
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalled();
    });
    expect(container).toBeEmptyDOMElement();
    consoleSpy.mockRestore();
  });
});