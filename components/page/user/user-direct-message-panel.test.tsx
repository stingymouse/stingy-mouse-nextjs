import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { UserDirectMessagePanel } from "./user-direct-message-panel";

const {
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  messageSuccessMock,
  messageErrorMock,
  dismissNotificationsByEntityMock,
  refreshNotificationsMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((value: { data?: unknown }) => value.data),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  dismissNotificationsByEntityMock: vi.fn(),
  refreshNotificationsMock: vi.fn(),
}));

vi.mock("antd", () => {
  const TextArea = ({
    value,
    onChange,
    placeholder,
    rows,
  }: {
    value?: string;
    onChange?: (event: { target: { value: string } }) => void;
    placeholder?: string;
    rows?: number;
  }) => (
    <textarea
      value={value}
      onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      placeholder={placeholder}
      rows={rows}
    />
  );

  return {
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
      <button type="button" onClick={onClick} data-loading={loading ? "true" : "false"}>
        {children}
      </button>
    ),
    Input: { TextArea },
    message: {
      success: messageSuccessMock,
      error: messageErrorMock,
    },
  };
});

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

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  getBackendErrorMessage: (error: unknown, fallback: string) =>
    error instanceof Error && error.message.trim() ? error.message.trim() : fallback,
  unwrapBackendData: (value: unknown) => unwrapBackendDataMock(value as { data?: unknown }),
}));

vi.mock("@/lib/notifications", () => ({
  dismissNotificationsByEntity: (...args: unknown[]) =>
    dismissNotificationsByEntityMock(...args),
  refreshNotifications: (...args: unknown[]) =>
    refreshNotificationsMock(...args),
}));

describe("UserDirectMessagePanel", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    dismissNotificationsByEntityMock.mockReset();
    refreshNotificationsMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
  });

  it("shows the sign-in prompt when the viewer is signed out", () => {
    useAuthMock.mockReturnValue({
      profile: null,
      loading: false,
    });

    render(<UserDirectMessagePanel userId="user-2" userName="Alex" />);

    expect(screen.getByText(/Sign in to message Alex\./i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open login/i })).toHaveAttribute("href", "/login");
  });

  it("loads and renders markdown messages for authenticated users", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "message-1",
          content: "**Hello** [site](https://example.com)",
          sender_id: "self-1",
          timestamp: "2026-05-21T10:00:00.000Z",
        },
      ],
    });

    render(<UserDirectMessagePanel userId="user-2" userName="Alex" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-message/detail",
        expect.objectContaining({
          method: "POST",
        }),
      );
    });

    const boldText = await screen.findByText("Hello");
    const link = screen.getByRole("link", { name: "site" });

    expect(boldText.tagName).toBe("STRONG");
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(messageErrorMock).not.toHaveBeenCalled();
  });

  it("marks the conversation read when it is opened", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<UserDirectMessagePanel userId="user-2" userName="Alex" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-message/read",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ id: "user-2" }),
        }),
      );
    });
  });

  it("still renders messages when the read mark fails", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user-message/read") {
        throw new Error("read endpoint unavailable");
      }
      return {
        data: [
          {
            pkey: "message-1",
            content: "still here",
            sender_id: "self-1",
            timestamp: "2026-05-21T10:00:00.000Z",
          },
        ],
      };
    });

    render(<UserDirectMessagePanel userId="user-2" userName="Alex" />);

    expect(await screen.findByText("still here")).toBeInTheDocument();
    expect(messageErrorMock).not.toHaveBeenCalled();
  });

  it("persists the draft per sender and conversation and isolates across accounts", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });
    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-user-3");
    window.localStorage.removeItem("StingyMouse-dm-draft-self-2-user-3");

    const first = render(
      <UserDirectMessagePanel userId="user-3" userName="Casey" />,
    );
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByPlaceholderText(/Send a message to Casey/), {
      target: { value: "half-written note" },
    });
    expect(window.localStorage.getItem("StingyMouse-dm-draft-self-1-user-3")).toBe(
      "half-written note",
    );
    first.unmount();

    const second = render(
      <UserDirectMessagePanel userId="user-3" userName="Casey" />,
    );
    await waitFor(() => {
      expect(
        (screen.getByPlaceholderText(/Send a message to Casey/) as HTMLTextAreaElement)
          .value,
      ).toBe("half-written note");
    });
    expect(screen.getByText("Draft restored from your last visit.")).toBeTruthy();

    // Switching to another signed-in account must NOT expose self-1's draft
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-2" },
      loading: false,
    });
    second.rerender(<UserDirectMessagePanel userId="user-3" userName="Casey" />);
    await waitFor(() => {
      expect(
        (screen.getByPlaceholderText(/Send a message to Casey/) as HTMLTextAreaElement)
          .value,
      ).toBe("");
    });

    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-user-3");
    window.localStorage.removeItem("StingyMouse-dm-draft-self-2-user-3");
  });

  it("offers quick emoji buttons and clears the draft after sending", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });
    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-user-4");

    render(<UserDirectMessagePanel userId="user-4" userName="Dana" />);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalled();
    });

    // Picker trigger plus the six quick-pick buttons share the insert label.
    expect(screen.getAllByLabelText("Insert emoji").length).toBeGreaterThanOrEqual(7);

    fireEvent.click(screen.getByTitle("👍"));
    const composer = screen.getByPlaceholderText(
      /Send a message to Dana/,
    ) as HTMLTextAreaElement;
    expect(composer.value).toBe("👍");
    expect(window.localStorage.getItem("StingyMouse-dm-draft-self-1-user-4")).toBe("👍");

    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });
    fireEvent.click(screen.getByRole("button", { name: /send/i }));
    await waitFor(() => {
      expect(window.localStorage.getItem("StingyMouse-dm-draft-self-1-user-4")).toBeNull();
    });
    expect(composer).toHaveValue("");
    expect(dismissNotificationsByEntityMock).toHaveBeenCalledWith("user", "user-4");
    expect(refreshNotificationsMock).toHaveBeenCalled();
    expect(messageSuccessMock).toHaveBeenCalledWith("Message sent.");
    expect(screen.queryByText("Draft restored from your last visit.")).toBeNull();

    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-user-4");
  });

  it("sorts fetched messages chronologically and scrolls to the latest message", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "msg-new",
          content: "Newest reply",
          sender_id: "user-2",
          timestamp: "2026-05-21T11:00:00.000Z",
        },
        {
          pkey: "msg-old",
          content: "Earlier hello",
          sender_id: "self-1",
          timestamp: "2026-05-21T10:00:00.000Z",
        },
      ],
    });

    render(<UserDirectMessagePanel userId="user-2" userName="Alex" />);

    const scrollContainer = await screen.findByTestId("message-scroll-container");
    await screen.findByText("Newest reply");

    const textOrder = scrollContainer.textContent ?? "";
    expect(textOrder.indexOf("Earlier hello")).toBeLessThan(
      textOrder.indexOf("Newest reply"),
    );

    Object.defineProperty(scrollContainer, "scrollHeight", {
      value: 640,
      configurable: true,
    });
    // Trigger another message load to verify scrollTop tracks scrollHeight
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "msg-latest",
          content: "Latest message",
          sender_id: "self-1",
          timestamp: "2026-05-21T12:00:00.000Z",
        },
      ],
    });
    fireEvent.change(screen.getByPlaceholderText(/Send a message to Alex/), {
      target: { value: "Latest message" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send/i }));

    await screen.findByText("Latest message");
    await waitFor(() => {
      expect(scrollContainer.scrollTop).toBe(640);
    });
    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-user-2");
  });

  it("surfaces the API error message when sending fails", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user-message/post") {
        throw new Error("Recipient unavailable");
      }
      return { data: [] };
    });

    render(<UserDirectMessagePanel userId="self-1" userName="Ada" />);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByPlaceholderText(/Send a message to Ada/), {
      target: { value: "note to self" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send/i }));

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Recipient unavailable");
    });

    window.localStorage.removeItem("StingyMouse-dm-draft-self-1-self-1");
  });
});
