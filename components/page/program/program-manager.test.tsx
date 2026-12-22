import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchMock, messageSuccessMock, messageErrorMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchMock(...args),
  unwrapBackendData: (response: { data?: unknown } | null) => response?.data,
}));

// antd's static message API spins up its own React root asynchronously; mock
// App.useApp's message the same way the taxonomy tests do.
vi.mock("antd", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  const mockMessage = {
    ...actual.message,
    success: messageSuccessMock,
    error: messageErrorMock,
  };
  return {
    ...actual,
    App: {
      useApp: () => ({ message: mockMessage }),
    },
    message: mockMessage,
  };
});

import { ProgramManager } from "./program-manager";

const PROGRAM_RECORD = {
  pkey: "p-1",
  entity_id: "b-1",
  entity_type: "b",
  name: "Costco membership",
  type: "membership",
  description: null,
  benefit_type: "percent_off",
  benefit_value: "5",
  signup_url: null,
  signup_steps: null,
  active: true,
};

function mockBackendResponses() {
  fetchMock.mockImplementation((path: string, init?: RequestInit) => {
    if (path === "/program/list") {
      return Promise.resolve({ data: [PROGRAM_RECORD] });
    }
    if (path === "/brand/list") {
      return Promise.resolve({ data: [{ pkey: "b-1", name: "Costco" }] });
    }
    if (path === "/site/list") {
      return Promise.resolve({ data: [] });
    }
    if (path === "/program/create" || String(path).includes("/program/")) {
      return Promise.resolve({ data: { ok: true } });
    }
    void init;
    return Promise.resolve({ data: null });
  });
}

describe("ProgramManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBackendResponses();
  });

  it("loads and renders existing programs with their offering and benefit", async () => {
    render(<ProgramManager />);

    expect(await screen.findByText("Costco membership")).toBeInTheDocument();
    expect(screen.getByTestId("program-manager").textContent).toContain("Brand");
    expect(fetchMock).toHaveBeenCalledWith(
      "/program/list",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("validates the required fields before creating", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");

    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Save/ }));

    expect(messageErrorMock).toHaveBeenCalledWith(
      "Program name and offering are required.",
    );
    expect(fetchMock).not.toHaveBeenCalledWith(
      "/program/create",
      expect.anything(),
    );
  });

  it("creates a program with the picked offering", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");

    fireEvent.click(screen.getByRole("button", { name: /New program/ }));

    const nameInput = await screen.findByLabelText("Program name");
    fireEvent.change(nameInput, { target: { value: "Sam's Club Plus" } });

    // Open the offering Select and pick the loaded brand.
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    const option = await screen.findByText("Costco");
    fireEvent.click(option);

    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/create",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"entity_id":"b-1"'),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Program created.");
  });

  it("updates an existing program through PUT /program/:id", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    const nameInput = await screen.findByLabelText("Program name");
    fireEvent.change(nameInput, { target: { value: "Costco Executive" } });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/p-1",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining("Costco Executive"),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Program updated.");
  });
});