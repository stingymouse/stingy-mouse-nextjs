import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((value: { data?: unknown }) => value.data),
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

vi.mock("antd", () => {
  const Table = <T extends Record<string, unknown>>({
    dataSource = [],
    columns = [],
    expandable,
    locale,
  }: {
    dataSource?: T[];
    columns?: Array<{
      key?: string;
      dataIndex?: string;
      render?: (value: unknown, record: T) => React.ReactNode;
      title?: React.ReactNode;
    }>;
    expandable?: {
      expandedRowRender?: (record: T) => React.ReactNode;
    };
    locale?: { emptyText?: React.ReactNode };
  }) => {
    if (!dataSource.length) {
      return <div>{locale?.emptyText ?? null}</div>;
    }

    return (
      <div>
        {dataSource.map((record, rowIndex) => (
          <div key={String(record.pkey ?? rowIndex)}>
            {columns.map((column, columnIndex) => {
              const value = column.dataIndex ? record[column.dataIndex] : undefined;
              return (
                <div key={column.key ?? column.dataIndex ?? columnIndex}>
                  {column.render ? column.render(value, record) : value == null ? null : String(value)}
                </div>
              );
            })}
            {expandable?.expandedRowRender ? <div>{expandable.expandedRowRender(record)}</div> : null}
          </div>
        ))}
      </div>
    );
  };

  return {
    Button: ({
      children,
      onClick,
      disabled,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
    Checkbox: ({
      checked,
      onChange,
      children,
    }: {
      checked?: boolean;
      onChange?: (event: { target: { checked: boolean } }) => void;
      children?: React.ReactNode;
    }) => (
      <label>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
        />
        {children}
      </label>
    ),
    Empty: ({ description }: { description?: React.ReactNode }) => <div>{description}</div>,
    Input: {
      TextArea: ({
        value,
        onChange,
        placeholder,
        disabled,
      }: {
        value?: string;
        onChange?: (event: { target: { value: string } }) => void;
        placeholder?: string;
        disabled?: boolean;
      }) => (
        <textarea
          value={value}
          onChange={(event) => onChange?.({ target: { value: event.target.value } })}
          placeholder={placeholder}
          disabled={disabled}
        />
      ),
    },
    message: {
      success: messageSuccessMock,
      error: messageErrorMock,
    },
    Select: ({
      value,
      options = [],
      onChange,
    }: {
      value?: string;
      options?: Array<{ value: string; label: string }>;
      onChange?: (value: string) => void;
    }) => (
      <button
        type="button"
        onClick={() => {
          const next = options.find((option) => option.value !== value) ?? options[0];
          if (next) {
            onChange?.(next.value);
          }
        }}
      >
        {value ?? "select"}
      </button>
    ),
    Switch: ({
      checked,
      onChange,
    }: {
      checked?: boolean;
      onChange?: (value: boolean) => void;
    }) => (
      <button type="button" onClick={() => onChange?.(!checked)}>
        {checked ? "on" : "off"}
      </button>
    ),
    Table,
    Tabs: ({
      activeKey,
      items = [],
      onChange,
      tabBarExtraContent,
    }: {
      activeKey?: string;
      items?: Array<{ key: string; label: React.ReactNode; children: React.ReactNode }>;
      onChange?: (key: string) => void;
      tabBarExtraContent?: React.ReactNode;
    }) => {
      const activeItem = items.find((item) => item.key === activeKey) ?? items[0];
      return (
        <div>
          <div>{tabBarExtraContent}</div>
          {items.map((item) => (
            <button key={item.key} type="button" onClick={() => onChange?.(item.key)}>
              {typeof item.label === "string" ? item.label : item.key}
            </button>
          ))}
          <div>{activeItem?.children}</div>
        </div>
      );
    },
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title }: { title?: React.ReactNode }) => <div>{title}</div>,
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (value: unknown) => unwrapBackendDataMock(value as { data?: unknown }),
}));

import { AdminPageClient } from "./admin-page-client";

describe("AdminPageClient", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    unwrapBackendDataMock.mockClear();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
  });

  it("shows the sign-in prompt when the viewer is signed out", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<AdminPageClient initialTab="news" />);

    expect(
      screen.getByText(/Sign in with an admin or moderator account to access this page\./i),
    ).toBeInTheDocument();
  });

  it("shows the no-access prompt for non-moderators", () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", Permission: { type: "user" } },
      loading: false,
    });

    render(<AdminPageClient initialTab="news" />);

    expect(
      screen.getByText(/Your current account does not have moderator access/i),
    ).toBeInTheDocument();
  });

  it("loads requests for moderators and refetches when the filter changes", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "admin-1", Permission: { type: "admin" } },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [
        {
          pkey: "request-1",
          type: "family",
          title: "Need a family",
          description: "Please add this family.",
          completed: false,
          reviewer_comment: "initial comment",
        },
      ],
    });

    render(<AdminPageClient initialTab="request" />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/requests/incomplete");
    });
    expect(screen.getByText("Need a family")).toBeInTheDocument();
    expect(screen.getByDisplayValue("initial comment")).toBeInTheDocument();

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "incomplete" }));
    });

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/requests");
    });
  });
});
