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

  it("shows the empty state when no programs are returned", async () => {
    fetchMock.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/program/list" ? [] : [] }),
    );

    render(<ProgramManager />);

    expect(
      await screen.findByText("No programs yet. Create the first one."),
    ).toBeInTheDocument();
  });

  it("reports catalog load failures", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new Error("brand list unavailable"));

    render(<ProgramManager />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(
        "We couldn't load programs.",
      );
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("rejects a non-positive benefit value before saving", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");
    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.change(await screen.findByLabelText("Program name"), {
      target: { value: "Discount membership" },
    });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    fireEvent.click(await screen.findByText("Costco"));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Benefit type" }));
    fireEvent.click(await screen.findByText("Dollar off"));
    fireEvent.change(await screen.findByLabelText("Benefit value"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    expect(messageErrorMock).toHaveBeenCalledWith(
      "Please enter a positive benefit value.",
    );
    expect(fetchMock).not.toHaveBeenCalledWith(
      "/program/create",
      expect.anything(),
    );
  });

  it("reports create failures and keeps the editor open", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ProgramManager />);
    await screen.findByText("Costco membership");
    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.change(await screen.findByLabelText("Program name"), {
      target: { value: "Sam's Club Plus" },
    });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    fireEvent.click(await screen.findByText("Costco"));
    fetchMock.mockRejectedValueOnce(new Error("create unavailable"));
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    expect(
      await screen.findByText("New program", { selector: ".ant-modal-title" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(
        "We couldn't create the program.",
      );
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("changes the offering to a site and saves its selected id", async () => {
    fetchMock.mockImplementation((path: string) => {
      if (path === "/brand/list") {
        return Promise.resolve({ data: [] });
      }
      if (path === "/site/list") {
        return Promise.resolve({ data: [{ pkey: "s-1", name: "Costco.com" }] });
      }
      if (path === "/program/list") {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: { ok: true } });
    });
    render(<ProgramManager />);
    await screen.findByText("No programs yet. Create the first one.");
    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering type" }));
    fireEvent.click(await screen.findByText("Site", { selector: ".ant-select-item-option-content" }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    fireEvent.click(await screen.findByText("Costco.com"));
    fireEvent.change(await screen.findByLabelText("Program name"), {
      target: { value: "Site membership" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/create",
        expect.objectContaining({ body: expect.stringContaining('"entity_type":"site"') }),
      );
    });
  });

  it("shows Card network selector for credit_card programs and submits card_network", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");

    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.change(await screen.findByLabelText("Program name"), {
      target: { value: "Costco Anywhere Visa" },
    });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    fireEvent.click(await screen.findByText("Costco"));

    // Switch Program type to Credit Card -> reveals Card network select
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Program type" }));
    fireEvent.click(
      await screen.findByText("Credit Card", {
        selector: ".ant-select-item-option-content",
      }),
    );

    const networkSelect = await screen.findByRole("combobox", {
      name: "Card network",
    });
    fireEvent.mouseDown(networkSelect);
    fireEvent.click(
      await screen.findByText("Visa", {
        selector: ".ant-select-item-option-content",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/create",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"card_network":"visa"'),
        }),
      );
    });
  });

  it("attaches a single program image URL and submits it when saving", async () => {
    render(<ProgramManager />);
    await screen.findByText("Costco membership");

    fireEvent.click(screen.getByRole("button", { name: /New program/ }));
    fireEvent.change(await screen.findByLabelText("Program name"), {
      target: { value: "Costco Executive" },
    });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Offering" }));
    fireEvent.click(await screen.findByText("Costco"));

    const urlInput = screen.getByLabelText("https://cdn.example.com/image.png");
    fireEvent.change(urlInput, {
      target: {
        value:
          "https://media.stingymouse.com/program-images/costco-executive-membership.svg",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add URL" }));

    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/create",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining(
            '"image":"https://media.stingymouse.com/program-images/costco-executive-membership.svg"',
          ),
        }),
      );
    });
  });

  it("toggles publish/unpublish inline, supports signup_steps, and auto-opens initialEditId", async () => {
    render(<ProgramManager initialEditId="p-1" />);

    const stepsInput = await screen.findByLabelText("How to sign up (steps)");
    fireEvent.change(stepsInput, {
      target: { value: "1. Join online\n2. Link in settings" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/p-1",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining("1. Join online"),
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/program/published/p-1",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ published: false }),
        }),
      );
      expect(messageSuccessMock).toHaveBeenCalledWith("Program unpublished.");
    });
  });
});
