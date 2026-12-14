import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  SettingsMessagesPanel,
  SettingsRequestsPanel,
  SettingsUnpublishedEntitiesPanel,
  SettingsUsersPanel,
} from "./settings-panels";

vi.mock("antd", () => {
  const Table = <T extends Record<string, unknown>>({
    dataSource = [],
    columns = [],
    locale,
    expandable,
    onChange,
    onRow,
  }: {
    dataSource?: T[];
    columns?: Array<{
      key?: string;
      dataIndex?: string;
      render?: (value: unknown, record: T) => React.ReactNode;
    }>;
    locale?: { emptyText?: React.ReactNode };
    expandable?: {
      expandedRowRender?: (record: T) => React.ReactNode;
      rowExpandable?: (record: T) => boolean;
    };
    onChange?: (
      pagination: unknown,
      filters: Record<string, (string | number | boolean)[] | null>,
    ) => void;
    onRow?: (record: T) => {
      className?: string;
      onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    };
  }) => {
    if (!dataSource.length) {
      return <div>{locale?.emptyText ?? null}</div>;
    }

    return (
      <div>
        {onChange ? (
          <button
            type="button"
            data-testid="table-filter-change"
            onClick={() => onChange({}, { status: ["accepted", "pending"] })}
          >
            trigger-change
          </button>
        ) : null}
        {dataSource.map((record, rowIndex) => (
          <div key={String(record.pkey ?? rowIndex)} {...onRow?.(record)}>
            {columns.map((column, columnIndex) => {
              const value = column.dataIndex ? record[column.dataIndex] : undefined;
              return (
                <div key={column.key ?? column.dataIndex ?? columnIndex}>
                  {column.render ? column.render(value, record) : value == null ? null : String(value)}
                </div>
              );
            })}
            {expandable?.expandedRowRender &&
            (expandable.rowExpandable ? expandable.rowExpandable(record) : true) ? (
              <div>{expandable.expandedRowRender(record)}</div>
            ) : null}
          </div>
        ))}
      </div>
    );
  };

  const TextArea = ({
    value,
    onChange,
    placeholder,
    disabled,
    rows,
  }: {
    value?: string;
    onChange?: (event: { target: { value: string } }) => void;
    placeholder?: string;
    disabled?: boolean;
    rows?: number;
  }) => (
    <textarea
      value={value}
      onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      placeholder={placeholder}
      disabled={disabled}
      rows={rows}
    />
  );

  const Search = ({
    value,
    onChange,
    onSearch,
    placeholder,
  }: {
    value?: string;
    onChange?: (event: { target: { value: string } }) => void;
    onSearch?: (value: string) => void;
    placeholder?: string;
  }) => (
    <div>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange?.({ target: { value: event.target.value } })}
      />
      <button type="button" onClick={() => onSearch?.(String(value ?? ""))}>
        search-submit
      </button>
    </div>
  );

  const Select = ({
    value,
    placeholder,
    disabled,
    options = [],
    onClick,
    onChange,
  }: {
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    options?: Array<{ label: string; value: string }>;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    onChange?: (value: string) => void;
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        const next = options.find((option) => option.value !== value) ?? options[0];
        if (next) {
          onChange?.(next.value);
        }
      }}
    >
      {value ?? placeholder ?? "select"}
    </button>
  );

  return {
    Empty: ({ description }: { description?: React.ReactNode }) => <div>{description}</div>,
    Table,
    Tag: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
    Tooltip: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    Avatar: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    Input: { TextArea, Search },
    Button: ({
      children,
      onClick,
      disabled,
      icon,
    }: {
      children?: React.ReactNode;
      onClick?: React.MouseEventHandler<HTMLButtonElement>;
      disabled?: boolean;
      icon?: React.ReactNode;
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
        {icon}
        {children}
      </button>
    ),
    Popconfirm: ({
      children,
      onConfirm,
    }: {
      children?: React.ReactNode;
      onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
    }) => (
      <div>
        {children}
        <button type="button" onClick={onConfirm}>
          confirm
        </button>
      </div>
    ),
    Select,
  };
});

vi.mock("next/image", () => ({
  default: ({ alt }: { alt?: string }) => <span data-testid="next-image">{alt ?? ""}</span>,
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

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({
    href,
    children,
  }: {
    href: string;
    children?: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

const settingsMessages = getCommonMessages("en").settings;

describe("SettingsMessagesPanel", () => {
  it("shows the conversation loading copy instead of the select-thread placeholder while detail is loading", () => {
    render(
      <SettingsMessagesPanel
        loading={false}
        detailLoading
        threads={[{ pkey: "thread-1", name: "Alex", email: "alex@example.com" }]}
        selectedThreadId="thread-1"
        setSelectedThreadId={() => {}}
        threadMessages={[]}
        profileId="self-1"
        threadText=""
        setThreadText={() => {}}
        onSendMessage={() => {}}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    expect(screen.getByText(settingsMessages.messages.loadingConversation)).toBeInTheDocument();
    expect(screen.queryByText(settingsMessages.messages.selectThread)).not.toBeInTheDocument();
    expect(screen.queryByText(settingsMessages.messages.noMessages)).not.toBeInTheDocument();
  });

  it("renders thread messages through the markdown renderer", () => {
    render(
      <SettingsMessagesPanel
        loading={false}
        detailLoading={false}
        threads={[{ pkey: "thread-1", name: "Alex", email: "alex@example.com" }]}
        selectedThreadId="thread-1"
        setSelectedThreadId={() => {}}
        threadMessages={[
          {
            pkey: "message-1",
            content: "**Bold update** [docs](https://example.com)",
            sender_id: "self-1",
            timestamp: "2026-05-21T10:00:00.000Z",
          },
        ]}
        profileId="self-1"
        threadText=""
        setThreadText={() => {}}
        onSendMessage={() => {}}
        locale="en"
        settingsMessages={settingsMessages}
        formatDate={() => "May 21"}
      />,
    );

    const boldText = screen.getByText("Bold update");
    const link = screen.getByRole("link", { name: "docs" });

    expect(boldText.tagName).toBe("STRONG");
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("May 21")).toBeInTheDocument();
  });

  it("renders request descriptions and reviewer comments through markdown in non-admin view", () => {
    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[
          {
            pkey: "request-1",
            title: "Draft request",
            description: "**Need help** with [details](https://example.com)",
            reviewer_comment: "_Reviewed_",
            status: "accepted",
          },
        ]}
        settingsMessages={settingsMessages}
        isAdminRequestView={false}
        requestStatusFilters={[]}
        setRequestStatusFilters={() => {}}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => "/request/1"}
        canOpenRequestDraftEditor={() => false}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "Reviewer"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId={null}
        requestCommentDrafts={{}}
        onRequestCommentDraftChange={() => {}}
        onReviewRequestAction={() => {}}
        onSaveReviewerComment={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: "Draft request" })).toHaveAttribute("href", "/request/1");
    expect(screen.getByText("Need help").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "details" })).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Reviewed").tagName).toBe("EM");
  });

  it("forwards request status filter changes and admin reviewer comment edits", () => {
    const setRequestStatusFilters = vi.fn();
    const onRequestCommentDraftChange = vi.fn();
    const onReviewRequestAction = vi.fn();
    const onSaveReviewerComment = vi.fn();

    render(
      <SettingsRequestsPanel
        loading={false}
        requests={[
          {
            pkey: "request-1",
            title: "Draft request",
            description: "Body",
            reviewer_comment: "",
            status: "pending",
          },
        ]}
        settingsMessages={settingsMessages}
        isAdminRequestView
        requestStatusFilters={[]}
        setRequestStatusFilters={setRequestStatusFilters}
        formatRequestTitle={(record) => record.title ?? "Untitled"}
        buildRequestHref={() => null}
        canOpenRequestDraftEditor={() => true}
        onOpenRequestEditor={() => {}}
        renderRequestOwner={() => "Submitter"}
        formatRequestStatus={(record) => record.status ?? "pending"}
        requestActionId={null}
        requestCommentDrafts={{ "request-1": "Existing draft" }}
        onRequestCommentDraftChange={onRequestCommentDraftChange}
        onReviewRequestAction={onReviewRequestAction}
        onSaveReviewerComment={onSaveReviewerComment}
      />,
    );

    fireEvent.click(screen.getByTestId("table-filter-change"));
    expect(setRequestStatusFilters).toHaveBeenCalledWith(["accepted", "pending"]);

    fireEvent.click(screen.getByRole("button", { name: "check" }));
    expect(onReviewRequestAction).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
      "accepted",
      "Request marked as accepted.",
    );

    fireEvent.click(screen.getByRole("button", { name: "close" }));
    fireEvent.click(screen.getByRole("button", { name: "confirm" }));
    expect(onReviewRequestAction).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
      "denied",
      "Request denied.",
    );

    fireEvent.change(screen.getByPlaceholderText("Add reviewer comment"), {
      target: { value: "Updated draft" },
    });
    expect(onRequestCommentDraftChange).toHaveBeenCalledWith("request-1", "Updated draft");

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSaveReviewerComment).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "request-1" }),
    );
  });

  it("selects unpublished entities from row clicks but ignores nested interactive controls", () => {
    const onSelectEntity = vi.fn();

    render(
      <SettingsUnpublishedEntitiesPanel
        loading={false}
        items={[
          {
            key: "item-1",
            kind: "item",
            entity: {
              pkey: "item-1",
              name: "Pending Item",
              created_at: "2026-05-21T10:00:00.000Z",
              updated_at: "2026-05-21T12:00:00.000Z",
            },
          },
        ]}
        locale="en"
        formatDate={() => "May 21"}
        onSelectEntity={onSelectEntity}
        renderEntityCreator={() => <button type="button">Owner action</button>}
        totalCount={1}
      />,
    );

    fireEvent.click(screen.getByText("Pending Item"));
    expect(onSelectEntity).toHaveBeenCalledWith(
      expect.objectContaining({ key: "item-1" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Owner action" }));
    expect(onSelectEntity).toHaveBeenCalledTimes(1);
  });

  it("forwards user search and permission change actions", () => {
    const onSearchDraftChange = vi.fn();
    const onSearch = vi.fn();
    const onPermissionChange = vi.fn();

    render(
      <SettingsUsersPanel
        loading={false}
        users={[
          {
            pkey: "user-1",
            name: "Alex",
            email: "alex@example.com",
            Permission: { pkey: "perm-default", type: "default", name: "Default" },
          },
          {
            pkey: "user-2",
            name: "Taylor",
            email: "taylor@example.com",
          },
        ]}
        locale="en"
        formatDate={() => "May 21"}
        searchDraft="alex"
        onSearchDraftChange={onSearchDraftChange}
        onSearch={onSearch}
        currentPage={1}
        totalUsers={2}
        permissionFilters={[{ text: "Default", value: "default" }]}
        resolvePermissionLabel={(record) =>
          typeof record?.name === "string" ? record.name : "User"
        }
        resolvePermissionFilterValue={() => "default"}
        resolveCurrentPermissionPkey={(record) =>
          record.pkey === "user-1" ? "perm-default" : null
        }
        isPermissionChangeDisabled={() => false}
        permissionActionId={null}
        permissionOptions={[
          { pkey: "perm-default", name: "Default", type: "default" },
          { pkey: "perm-moderator", name: "Moderator", type: "moderator" },
          { pkey: "perm-type", name: null, type: "reviewer" },
          { pkey: "perm-raw", name: null, type: null },
        ]}
        onPermissionChange={onPermissionChange}
        onPageChange={() => {}}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Search by name or email"), {
      target: { value: "alex updated" },
    });
    expect(onSearchDraftChange).toHaveBeenCalledWith("alex updated");

    fireEvent.click(screen.getByRole("button", { name: "search-submit" }));
    expect(onSearch).toHaveBeenCalledWith("alex");

    fireEvent.click(screen.getByRole("button", { name: "perm-default" }));
    expect(onPermissionChange).toHaveBeenCalledWith(
      expect.objectContaining({ pkey: "user-1" }),
      "perm-moderator",
    );
  });
});
