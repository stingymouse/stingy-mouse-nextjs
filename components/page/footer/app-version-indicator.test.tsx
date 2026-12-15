import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppVersionIndicator } from "./app-version-indicator";

describe("AppVersionIndicator", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the frontend version and the backend version when the API responds", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "1.2.3");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_ORIGIN", "https://api.example.com/");
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: { name: "stingy-mouse-backend", version: "0.3.0" } }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    render(<AppVersionIndicator />);

    expect(screen.getByTestId("app-version-indicator")).toHaveTextContent(
      "Frontend v1.2.3",
    );

    await waitFor(() => {
      expect(screen.getByTestId("backend-version")).toHaveTextContent(
        "Backend v0.3.0",
      );
    });
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.com/version");
  });

  it("shows only the frontend version when the API is unreachable", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "1.2.3");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_ORIGIN", "https://api.example.com");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );

    render(<AppVersionIndicator />);

    await waitFor(() => {
      expect(screen.getByTestId("app-version-indicator")).toBeInTheDocument();
    });
    expect(screen.getByTestId("app-version-indicator")).toHaveTextContent(
      "Frontend v1.2.3",
    );
    expect(screen.queryByTestId("backend-version")).not.toBeInTheDocument();
  });

  it("skips the backend fetch when no backend origin is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_ORIGIN", "");
    vi.stubEnv("BACKEND_ORIGIN", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<AppVersionIndicator />);

    expect(screen.getByTestId("app-version-indicator")).toHaveTextContent(
      "Frontend v0.0.0",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId("backend-version")).not.toBeInTheDocument();
  });

  it("ignores non-ok responses and malformed payloads", async () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_ORIGIN", "https://api.example.com");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 500 })),
    );

    render(<AppVersionIndicator />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(screen.queryByTestId("backend-version")).not.toBeInTheDocument();
  });
});