import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock, messageSuccessMock, messageErrorMock } =
  vi.hoisted(() => ({
    fetchBackendWithAuthMock: vi.fn(),
    messageSuccessMock: vi.fn(),
    messageErrorMock: vi.fn(),
  }));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocaleOrDefault: () => "en",
}));

vi.mock("antd", async (importOriginal) => {
  const actual = await importOriginal<typeof import("antd")>();
  return {
    ...actual,
    App: {
      ...actual.App,
      useApp: () => ({
        message: {
          success: messageSuccessMock,
          error: messageErrorMock,
        },
      }),
    },
  };
});

import { CatalogRequestModal } from "./catalog-request-modal";

describe("CatalogRequestModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pre-fills the chosen request type and submits an add request", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: { pkey: "req-1" } });
    const onClose = vi.fn();
    const onSubmitted = vi.fn();

    render(
      <CatalogRequestModal
        open
        onClose={onClose}
        initialType="category"
        mode="add"
        onSubmitted={onSubmitted}
      />,
    );

    expect(screen.getByText("Request new Item Category")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Please add Smart Home > Doorbells" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    ) as { type: string; title: string; description: string };
    expect(body.type).toBe("category");
    expect(body.title).toBe("Request new Item Category");
    expect(body.description).toContain("Please add Smart Home > Doorbells");
    expect(messageSuccessMock).toHaveBeenCalled();
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("includes target context for change requests and surfaces submit errors", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("boom"));

    render(
      <CatalogRequestModal
        open
        onClose={vi.fn()}
        initialType="program"
        mode="change"
        targetName="B&H Payboo"
        targetContext="B&H Payboo (B&H Photo)"
        entityId="entity-99"
      />,
    );

    expect(screen.getByText("Request change: B&H Payboo")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Update APR details" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    ) as { entity_id?: string; type: string; description: string };
    expect(body.entity_id).toBe("entity-99");
    expect(body.type).toBe("program");
    expect(body.description).toContain("Target: B&H Payboo (B&H Photo)");
    expect(body.description).toContain("Update APR details");
    expect(messageErrorMock).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("validates empty description and returns null when closed", () => {
    const { container, rerender } = render(
      <CatalogRequestModal
        open={false}
        onClose={vi.fn()}
        initialType="family"
      />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(
      <CatalogRequestModal
        open
        onClose={vi.fn()}
        initialType="family"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));
    expect(screen.getByText("Add some request details.")).toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });
});
