import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadFile } from "antd";

import { getAppMessages } from "@/i18n/get-app-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { RequestPageClient } from "@/components/page/request/request-page-client";
import { EntityImageAssociationField } from "./entity-image-association-field";
import { EntityManagementPanel } from "./entity-management-panel";
import { EntitySocialActions } from "./entity-social-actions";

type MockFormInstance<T extends Record<string, unknown> = Record<string, unknown>> = {
  getFieldValue: (name: string) => unknown;
  getFieldsValue: () => T;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldsValue: (values: Partial<T>) => void;
  resetFields: () => void;
  validateFields: () => Promise<T>;
  __subscribe: (listener: () => void) => () => void;
  __setOnValuesChange: (cb?: (changed: Record<string, unknown>, all: T) => void) => void;
  __userChange: (name: string, value: unknown) => void;
  __initDefaults: (defaults?: Partial<T>) => void;
};

const {
  useAuthMock,
  useLocaleMock,
  usePathnameMock,
  routerPushMock,
  routerRefreshMock,
  fetchBackendWithAuthMock,
  fetchAppApiWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
  uploadBeforeResults,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  usePathnameMock: vi.fn(),
  routerPushMock: vi.fn(),
  routerRefreshMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  fetchAppApiWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  uploadBeforeResults: [] as unknown[],
}));

vi.mock("antd", () => {
  const FormContext = React.createContext<{
    form: MockFormInstance | null;
    disabled?: boolean;
  }>({ form: null });

  function createMockForm<T extends Record<string, unknown>>(): MockFormInstance<T> {
    let values: Record<string, unknown> = {};
    let initialized = false;
    const listeners = new Set<() => void>();
    let onValuesChangeCb: ((changed: Record<string, unknown>, all: T) => void) | undefined;

    const notify = () => {
      for (const listener of listeners) {
        listener();
      }
    };

    return {
      getFieldValue: (name) => values[name],
      getFieldsValue: () => ({ ...values }) as T,
      setFieldValue: (name, value) => {
        values = { ...values, [name]: value };
        notify();
      },
      setFieldsValue: (next) => {
        values = { ...values, ...next };
        notify();
      },
      resetFields: () => {
        values = {};
        notify();
      },
      validateFields: async () => ({ ...values }) as T,
      __subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      __setOnValuesChange: (cb) => {
        onValuesChangeCb = cb;
      },
      __userChange: (name, value) => {
        values = { ...values, [name]: value };
        notify();
        onValuesChangeCb?.({ [name]: value }, { ...values } as T);
      },
      __initDefaults: (defaults) => {
        if (!initialized && defaults) {
          initialized = true;
          values = { ...defaults, ...values };
        }
      },
    };
  }

  function useForm<T extends Record<string, unknown>>() {
    const ref = React.useRef<MockFormInstance<T> | null>(null);
    if (!ref.current) {
      ref.current = createMockForm<T>();
    }
    return [ref.current] as const;
  }

  function useWatch(name: string, form?: MockFormInstance) {
    const [, setTick] = React.useState(0);
    React.useEffect(() => {
      if (!form) {
        return;
      }
      return form.__subscribe(() => setTick((count) => count + 1));
    }, [form]);
    return form?.getFieldValue(name);
  }

  const FormComponent = ({
    form,
    disabled,
    initialValues,
    onValuesChange,
    children,
  }: {
    form?: MockFormInstance;
    disabled?: boolean;
    initialValues?: Record<string, unknown>;
    onValuesChange?: (changed: Record<string, unknown>, all: Record<string, unknown>) => void;
    children?: React.ReactNode;
  }) => {
    if (form) {
      form.__initDefaults(initialValues);
      form.__setOnValuesChange(onValuesChange);
    }
    return (
      <FormContext.Provider value={{ form: form ?? null, disabled }}>
        <form>{children}</form>
      </FormContext.Provider>
    );
  };

  const FormItem = ({
    name,
    label,
    valuePropName,
    noStyle,
    children,
  }: {
    name?: string;
    label?: React.ReactNode;
    valuePropName?: string;
    noStyle?: boolean;
    children?: React.ReactNode;
  }) => {
    const { form, disabled } = React.useContext(FormContext);
    const [, setTick] = React.useState(0);

    React.useEffect(() => {
      if (!form) {
        return;
      }
      return form.__subscribe(() => setTick((count) => count + 1));
    }, [form]);

    let control = children;
    if (name && form && React.isValidElement<Record<string, unknown>>(children)) {
      const value = form.getFieldValue(name);
      const isChecked = valuePropName === "checked";
      const originalOnChange = children.props.onChange as ((arg: unknown) => void) | undefined;

      control = React.cloneElement(children, {
        ...(isChecked ? { checked: Boolean(value) } : { value: value ?? "" }),
        disabled: typeof children.props.disabled === "boolean" ? children.props.disabled : disabled,
        "data-field": name,
        onChange: (eventOrValue: unknown) => {
          let nextValue: unknown = eventOrValue;
          if (
            eventOrValue &&
            typeof eventOrValue === "object" &&
            "target" in eventOrValue &&
            eventOrValue.target &&
            typeof eventOrValue.target === "object"
          ) {
            const target = eventOrValue.target as { value?: unknown; checked?: boolean };
            nextValue = isChecked ? Boolean(target.checked) : target.value;
          }
          form.__userChange(name, nextValue);
          originalOnChange?.(eventOrValue);
        },
      });
    }

    if (noStyle) {
      return <>{control}</>;
    }

    return (
      <div>
        {label ? <label htmlFor={name}>{label}</label> : null}
        {control}
      </div>
    );
  };

  const Form = Object.assign(FormComponent, {
    Item: FormItem,
    useForm,
    useWatch,
  });

  const InputBase = ({
    value,
    onChange,
    onPressEnter,
    disabled,
    placeholder,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    onPressEnter?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
    disabled?: boolean;
    placeholder?: string;
    "data-field"?: string;
  }) => (
    <input
      id={dataField}
      data-testid={dataField ? `input-${dataField}` : "external-url-input"}
      value={value ?? ""}
      onChange={onChange}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          onPressEnter?.(event);
        }
      }}
      disabled={disabled}
      placeholder={placeholder}
    />
  );

  const TextArea = ({
    value,
    onChange,
    disabled,
    placeholder,
    rows,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
    disabled?: boolean;
    placeholder?: string;
    rows?: number;
    "data-field"?: string;
  }) => (
    <textarea
      id={dataField}
      data-testid={dataField ? `textarea-${dataField}` : undefined}
      value={value ?? ""}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder}
      rows={rows}
    />
  );

  const Input = Object.assign(InputBase, { TextArea });

  const Select = ({
    value,
    onChange,
    showSearch,
    options = [],
    disabled,
    placeholder,
    notFoundContent,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: (val: string) => void;
    showSearch?: { onSearch?: (keyword: string) => void };
    options?: Array<{ label: string; value: string }>;
    disabled?: boolean;
    placeholder?: string;
    notFoundContent?: React.ReactNode;
    "data-field"?: string;
  }) => (
    <div>
      <select
        id={dataField}
        data-testid={dataField ? `select-${dataField}` : undefined}
        value={value ?? ""}
        disabled={disabled}
        aria-label={placeholder}
        onChange={(event) => onChange?.(event.target.value)}
      >
        <option value="">{placeholder ?? ""}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {showSearch?.onSearch ? (
        <input
          data-testid={`search-${dataField ?? "select"}`}
          placeholder="search-options"
          onChange={(event) => showSearch.onSearch?.(event.target.value)}
        />
      ) : null}
      {notFoundContent ? <span data-testid={`notfound-${dataField}`}>{notFoundContent}</span> : null}
    </div>
  );

  const Switch = ({
    checked,
    onChange,
    "aria-label": ariaLabel,
    "data-field": dataField,
  }: {
    checked?: boolean;
    onChange?: (checked: boolean) => void;
    "aria-label"?: string;
    "data-field"?: string;
  }) => (
    <input
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      data-testid={dataField ? `switch-${dataField}` : undefined}
      checked={Boolean(checked)}
      onChange={(event) => onChange?.(event.target.checked)}
    />
  );

  const Modal = ({
    open,
    title,
    okText,
    cancelText,
    okButtonProps,
    footer,
    onOk,
    onCancel,
    children,
  }: {
    open?: boolean;
    title?: React.ReactNode;
    okText?: React.ReactNode;
    cancelText?: React.ReactNode;
    okButtonProps?: { disabled?: boolean };
    footer?: React.ReactNode | null;
    onOk?: () => void;
    onCancel?: () => void;
    children?: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-label={typeof title === "string" ? title : "modal"}>
        <h3>{title}</h3>
        {children}
        {footer === null ? (
          <button type="button" onClick={onCancel}>
            Close modal
          </button>
        ) : (
          <div>
            <button type="button" onClick={onCancel}>
              {cancelText ?? "Cancel"}
            </button>
            <button type="button" disabled={okButtonProps?.disabled} onClick={onOk}>
              {okText ?? "OK"}
            </button>
          </div>
        )}
      </div>
    ) : null;

  const Popconfirm = ({
    title,
    okText,
    onConfirm,
    children,
  }: {
    title?: React.ReactNode;
    okText?: React.ReactNode;
    onConfirm?: () => void;
    children?: React.ReactNode;
  }) => (
    <div>
      {children}
      <button type="button" aria-label={`confirm-${String(title ?? "")}`} onClick={onConfirm}>
        {okText ?? "Confirm"}
      </button>
    </div>
  );

  const Table = <T extends Record<string, unknown>>({
    dataSource = [],
    columns = [],
    locale,
  }: {
    dataSource?: T[];
    columns?: Array<{
      key?: string;
      dataIndex?: string;
      render?: (value: unknown, record: T) => React.ReactNode;
    }>;
    locale?: { emptyText?: React.ReactNode };
  }) => {
    if (!dataSource.length) {
      return <div data-testid="table-empty">{locale?.emptyText ?? null}</div>;
    }

    return (
      <div data-testid="requests-table">
        {dataSource.map((record, rowIndex) => (
          <div key={String(record.pkey ?? rowIndex)} data-testid="request-row">
            {columns.map((column, colIndex) => {
              const value = column.dataIndex ? record[column.dataIndex] : undefined;
              return (
                <div key={column.key ?? column.dataIndex ?? colIndex}>
                  {column.render ? column.render(value, record) : String(value ?? "")}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  const UploadBase = ({
    fileList = [],
    beforeUpload,
    onChange,
    onRemove,
    children,
  }: {
    fileList?: UploadFile[];
    beforeUpload?: (file: File) => unknown;
    onChange?: (info: { fileList: UploadFile[] }) => void;
    onRemove?: (file: UploadFile) => void;
    children?: React.ReactNode;
  }) => (
    <div data-testid="mock-upload">
      {children}
      <button
        type="button"
        data-testid="upload-bad-type"
        onClick={() => {
          const badFile = new File(["doc"], "doc.pdf", { type: "application/pdf" });
          uploadBeforeResults.push(beforeUpload?.(badFile));
        }}
      >
        Upload PDF
      </button>
      <button
        type="button"
        data-testid="upload-too-large"
        onClick={() => {
          const bigFile = new File(["x"], "huge.png", { type: "image/png" });
          Object.defineProperty(bigFile, "size", { value: 6 * 1024 * 1024 });
          uploadBeforeResults.push(beforeUpload?.(bigFile));
        }}
      >
        Upload Large
      </button>
      <button
        type="button"
        data-testid="upload-valid-image"
        onClick={() => {
          const okFile = new File(["img"], "photo.png", { type: "image/png" });
          uploadBeforeResults.push(beforeUpload?.(okFile));
          onChange?.({
            fileList: [
              ...fileList,
              {
                uid: "local-photo",
                name: "photo.png",
                status: "done",
                originFileObj: okFile as UploadFile["originFileObj"],
              },
            ],
          });
        }}
      >
        Upload Valid
      </button>
      {fileList.map((file) => (
        <button
          key={file.uid}
          type="button"
          data-testid={`remove-${file.uid}`}
          onClick={() => onRemove?.(file)}
        >
          Remove {file.name}
        </button>
      ))}
    </div>
  );

  const Upload = Object.assign(UploadBase, {
    LIST_IGNORE: "__LIST_IGNORE__",
  });

  const Button = ({
    children,
    onClick,
    disabled,
    loading,
    icon,
  }: {
    children?: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-loading={loading ? "true" : "false"}
    >
      {icon}
      {children}
    </button>
  );

  const Tooltip = ({
    title,
    children,
  }: {
    title?: React.ReactNode;
    children?: React.ReactNode;
  }) => <div data-tooltip={typeof title === "string" ? title : ""}>{children}</div>;

  const antdMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
  };

  const Empty = ({
    description,
    image,
  }: {
    description?: React.ReactNode;
    image?: React.ReactNode;
  }) => (
    <div>
      {image}
      {description}
    </div>
  );

  return {
    App: {
      useApp: () => ({ message: antdMessage }),
    },
    Button,
    Empty,
    Form,
    Input,
    Modal,
    Popconfirm,
    Select,
    Switch,
    Table,
    Tooltip,
    Upload,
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

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
  useLocaleOrDefault: () => useLocaleMock().locale,
}));

vi.mock("@/components/page/shared/app-button-link", () => ({
  AppButtonLink: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title, description }: { title: string; description: string }) => (
    <div data-testid="page-intro">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("@/components/page/shared/markdown-content", () => ({
  MarkdownEditorPreview: ({
    editor,
    preview,
  }: {
    editor: React.ReactNode;
    preview?: string;
  }) => (
    <div>
      {editor}
      <div data-testid="markdown-preview">{preview ?? ""}</div>
    </div>
  ),
}));

vi.mock("@/components/page/news/news-save-page-client", () => ({
  NewsSavePageClient: ({
    initialId,
    footerAction,
    onViewNews,
  }: {
    initialId?: string;
    footerAction?: React.ReactNode;
    onViewNews?: () => void;
  }) => (
    <div data-testid="editor-news">
      <span>news:{initialId}</span>
      {footerAction}
      <button type="button" data-testid="editor-complete" onClick={onViewNews}>
        Complete news
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/item/item-save-page-client", () => ({
  ItemSavePageClient: ({
    initialId,
    footerAction,
    onViewItem,
  }: {
    initialId?: string;
    footerAction?: React.ReactNode;
    onViewItem?: () => void;
  }) => (
    <div data-testid="editor-item">
      <span>item:{initialId}</span>
      {footerAction}
      <button type="button" data-testid="editor-complete" onClick={onViewItem}>
        Complete item
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/brand/brand-save-page-client", () => ({
  BrandSavePageClient: ({
    initialId,
    footerAction,
    onSubmitted,
    extraContent,
  }: {
    initialId?: string;
    footerAction?: React.ReactNode;
    onSubmitted?: (id: string) => void;
    extraContent?: React.ReactNode;
  }) => (
    <div data-testid="editor-brand">
      <span>brand:{initialId}</span>
      {extraContent}
      {footerAction}
      <button type="button" data-testid="editor-complete" onClick={() => onSubmitted?.("brand-1")}>
        Complete brand
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/site/site-save-page-client", () => ({
  SiteSavePageClient: ({
    initialId,
    footerAction,
    onSubmitted,
  }: {
    initialId?: string;
    footerAction?: React.ReactNode;
    onSubmitted?: (id: string) => void;
  }) => (
    <div data-testid="editor-site">
      <span>site:{initialId}</span>
      {footerAction}
      <button type="button" data-testid="editor-complete" onClick={() => onSubmitted?.("site-1")}>
        Complete site
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/event/event-create-panel", () => ({
  EventCreatePanel: ({
    initialId,
    footerAction,
    onSubmitted,
  }: {
    initialId?: string;
    footerAction?: React.ReactNode;
    onSubmitted?: (id: string) => void;
  }) => (
    <div data-testid="editor-event">
      <span>event:{initialId}</span>
      {footerAction}
      <button type="button" data-testid="editor-complete" onClick={() => onSubmitted?.("event-1")}>
        Complete event
      </button>
    </div>
  ),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
    fetchAppApiWithAuth: (...args: unknown[]) => fetchAppApiWithAuthMock(...args),
  };
});

const moderatorProfile = {
  pkey: "mod-1",
  Permission: { type: "moderator", name: "Moderator" },
};

const regularProfile = {
  pkey: "user-1",
  Permission: { type: "user", name: "User" },
};

describe("EntityManagementPanel", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    usePathnameMock.mockReset();
    routerPushMock.mockReset();
    routerRefreshMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    fetchAppApiWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    usePathnameMock.mockReturnValue("/item-detail/item-1");
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("toggles inline edit mode with dimming, publishes/unpublishes, and deletes across entity kinds", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchAppApiWithAuthMock.mockResolvedValue({ ok: true });
    fetchBackendWithAuthMock.mockResolvedValue({ ok: true });

    const { unmount } = render(
      <div>
        <div data-testid="dim-target" data-edit-dim="detail-body" />
        <EntityManagementPanel
          kind="news"
          entityId="news-1"
          entityTitle="Holiday Deal"
          entity={{ pkey: "news-1", published: true }}
          dimTargetId="detail-body"
        />
      </div>,
    );

    const dimTarget = screen.getByTestId("dim-target");
    expect(dimTarget).not.toHaveClass("opacity-35");

    fireEvent.click(screen.getByRole("button", { name: "Edit mode" }));
    expect(screen.getByTestId("editor-news")).toBeInTheDocument();
    expect(dimTarget).toHaveClass("opacity-35");

    // Unpublish news -> pushes to list path and refreshes
    fireEvent.click(screen.getByRole("button", { name: "Unpublish news" }));
    await waitFor(() => {
      expect(fetchAppApiWithAuthMock).toHaveBeenCalledWith(
        "/api/entity/news-1/published",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ kind: "news", published: false }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Holiday Deal unpublished.");
    expect(routerPushMock).toHaveBeenCalledWith("/news-list");
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);

    // Publish again -> refreshes only (no push)
    routerPushMock.mockReset();
    fireEvent.click(screen.getByRole("button", { name: "Publish news" }));
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Holiday Deal published.");
    });
    expect(routerPushMock).not.toHaveBeenCalled();

    // Publish error path
    fetchAppApiWithAuthMock.mockRejectedValueOnce(new Error("patch fail"));
    fireEvent.click(screen.getByRole("button", { name: "Unpublish news" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't unpublish Holiday Deal.");
    });

    // Delete failure then success
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("archive fail"));
    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Holiday Deal?" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't remove Holiday Deal.");
    });

    fetchBackendWithAuthMock.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Holiday Deal?" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/admin/archive-news/news-1", { method: "POST" });
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Holiday Deal was removed.");
    expect(routerPushMock).toHaveBeenCalledWith("/news-list");

    // Complete editor callback closes editor
    fireEvent.click(screen.getByTestId("editor-complete"));
    expect(screen.queryByTestId("editor-news")).not.toBeInTheDocument();
    expect(dimTarget).not.toHaveClass("opacity-35");
    unmount();
  });

  it("renders modal editors for item, brand, site, and event kinds and invokes onDeleted callback", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ ok: true });
    const onDeleted = vi.fn();

    const kinds = [
      { kind: "item" as const, testId: "editor-item" },
      { kind: "brand" as const, testId: "editor-brand" },
      { kind: "site" as const, testId: "editor-site" },
      { kind: "event" as const, testId: "editor-event" },
    ];

    for (const entry of kinds) {
      const { unmount } = render(
        <EntityManagementPanel
          kind={entry.kind}
          entityId={`${entry.kind}-1`}
          entityTitle={`Title ${entry.kind}`}
          entity={{ pkey: `${entry.kind}-1`, published: 0 }}
          variant="inline"
          editorMode="modal"
          onDeleted={onDeleted}
          extraEditorContent={<span data-testid="extra-content">Extra</span>}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Edit mode" }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(`Edit Title ${entry.kind}`)).toBeInTheDocument();
      expect(screen.getByTestId(`editor-type-badge-${entry.kind}`)).toBeInTheDocument();
      expect(screen.getByTestId(entry.testId)).toBeInTheDocument();

      if (entry.kind === "brand") {
        expect(screen.getByTestId("extra-content")).toBeInTheDocument();
        // Delete with custom onDeleted callback
        fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Title brand?" }));
        await waitFor(() => {
          expect(onDeleted).toHaveBeenCalledTimes(1);
        });
      }

      if (entry.kind === "site") {
        fireEvent.click(screen.getByRole("button", { name: "Close modal" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      } else {
        fireEvent.click(screen.getByTestId("editor-complete"));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      }

      unmount();
    }

    // Also test publish error when published is false
    fetchAppApiWithAuthMock.mockRejectedValueOnce(new Error("publish fail"));
    render(
      <EntityManagementPanel
        kind="item"
        entityId="item-pub"
        entityTitle="Unpub Item"
        entity={{ pkey: "item-pub", published: "0" }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit mode" }));
    fireEvent.click(screen.getByRole("button", { name: "Publish item" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't publish Unpub Item.");
    });
  });

  it("handles signed-out, loading, and signed-in change requests including expired toggle and errors", async () => {
    // Signed out
    useAuthMock.mockReturnValue({ profile: null, loading: false });
    const { rerender } = render(
      <EntityManagementPanel
        kind="news"
        entityId="news-2"
        entityTitle="Deal Post"
        entity={{ pkey: "news-2" }}
        showExpiredToggle
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Request change" }));
    expect(screen.getByText(/You need to sign in before you can request a change/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Go to login" }));
    expect(routerPushMock).toHaveBeenCalledWith("/login?redirect=%2Fitem-detail%2Fitem-1");
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Auth loading
    useAuthMock.mockReturnValue({ profile: null, loading: true });
    rerender(
      <EntityManagementPanel
        kind="news"
        entityId="news-2"
        entityTitle="Deal Post"
        entity={{ pkey: "news-2" }}
        showExpiredToggle
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Request change" }));
    expect(screen.getByText("Checking your account…")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));

    // Signed-in regular user with expired toggle
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({ data: { pkey: "req-1" } })
      .mockRejectedValueOnce(new Error("request fail"));

    rerender(
      <EntityManagementPanel
        kind="news"
        entityId="news-2"
        entityTitle="Deal Post"
        entity={{ pkey: "news-2" }}
        showExpiredToggle
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Request change" }));
    const sendBtn = screen.getByRole("button", { name: "Send request" });
    expect(sendBtn).toBeDisabled();

    // Flipping expired switch enables submission even with empty text
    fireEvent.click(screen.getByRole("switch", { name: "Expired" }));
    expect(sendBtn).not.toBeDisabled();

    fireEvent.change(screen.getByTestId("textarea-details"), {
      target: { value: "  Deal ended today  " },
    });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            entity_id: "news-2",
            type: "news",
            title: "Request to change: Deal Post",
            description: "Expired: yes\nDeal ended today",
          }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Change request submitted.");

    // Submit error path without expired toggle
    rerender(
      <EntityManagementPanel
        kind="item"
        entityId="item-2"
        entityTitle="Mouse"
        entity={{ pkey: "item-2" }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Request change" }));
    fireEvent.change(screen.getByTestId("textarea-details"), {
      target: { value: "Fix model name" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't submit that change request.");
    });
  });
});

vi.mock("@/components/page/settings/watch-item-management-drawer", () => ({
  WatchItemManagementDrawer: ({
    open,
    onClose,
    onUnwatched,
  }: {
    open: boolean;
    onClose: () => void;
    onUnwatched: () => void;
  }) =>
    open ? (
      <div role="dialog" aria-label="Watched">
        <button onClick={onClose}>Close watch drawer</button>
        <button onClick={onUnwatched}>Stop watching</button>
      </div>
    ) : null,
}));

describe("EntitySocialActions", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  const refreshProfile = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    usePathnameMock.mockReturnValue("/brand-detail/brand-1");
    fetchBackendWithAuthMock.mockReset();
    messageErrorMock.mockReset();
    refreshProfile.mockClear();
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => consoleErrorSpy.mockRestore());

  it.each([
    ["news", "Like"],
    ["item", "Watch"],
    ["brand", "Bookmark"],
    ["site", "Bookmark"],
  ] as const)(
    "offers only %s's save action when signed out",
    (entityType, label) => {
      useAuthMock.mockReturnValue({ user: null, profile: null });
      render(
        <EntitySocialActions entityId="entity-1" entityType={entityType} />,
      );
      const links = screen.getAllByRole("link");
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveTextContent(label);
      expect(links[0]).toHaveAttribute(
        "href",
        "/login?redirect=%2Fbrand-detail%2Fbrand-1",
      );
    },
  );

  it("uses the bookmark endpoint for brands and rolls back a failed save", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      refreshProfile,
      profile: {
        User_watch: [{ entity_id: "brand-1", watching: true }],
        User_reaction: [{ entity_id: "brand-1" }],
      },
    });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error("save failed"));
    render(<EntitySocialActions entityId="brand-1" entityType="brand" />);
    expect(
      screen.queryByRole("button", { name: "Liked" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Bookmarked/ }));
    await waitFor(() =>
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-watch/watch",
        {
          method: "PUT",
          body: JSON.stringify({
            id: "brand-1",
            type: "brand",
            enabled: false,
          }),
        },
      ),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Bookmark/ }),
      ).not.toHaveAttribute("disabled"),
    );
    fireEvent.click(screen.getByRole("button", { name: /Bookmark/ }));
    await waitFor(() =>
      expect(messageErrorMock).toHaveBeenCalledWith(
        getEntityDetailMessages("en").socialActions.errors.bookmark,
      ),
    );
    expect(screen.getByRole("button", { name: /Bookmark/ })).toHaveTextContent(
      "Bookmark",
    );
    expect(refreshProfile).toHaveBeenCalledTimes(1);
  });

  it("uses likes for news, supports the profile alias, and rolls back a failed unlike", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      refreshProfile,
      profile: {
        User_watch: [{ entity_id: "news-1" }],
        User_mood_foreign_entity: [{ entity_id: "news-1", mood: 1 }],
      },
    });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("unlike failed"));
    render(<EntitySocialActions entityId="news-1" entityType="news" />);
    expect(
      screen.queryByRole("button", { name: /Bookmark/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Liked" }));
    await waitFor(() =>
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/like/news-1",
        {
          method: "PUT",
          body: JSON.stringify({ enabled: false }),
        },
      ),
    );
    await waitFor(() =>
      expect(messageErrorMock).toHaveBeenCalledWith(
        getEntityDetailMessages("en").socialActions.errors.like,
      ),
    );
    expect(screen.getByRole("button", { name: "Liked" })).toBeInTheDocument();
  });

  it("toggles news likes through the news route with an encoded id and no generic entity payload", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      refreshProfile,
      profile: { User_watch: [{ entity_id: "news/1" }], User_reaction: [] },
    });
    fetchBackendWithAuthMock.mockResolvedValue({});
    render(<EntitySocialActions entityId="news/1" entityType="news" />);

    fireEvent.click(screen.getByRole("button", { name: "Like" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Liked" })).not.toHaveAttribute(
        "disabled",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Liked" }));
    await waitFor(() => expect(refreshProfile).toHaveBeenCalledTimes(2));

    expect(fetchBackendWithAuthMock.mock.calls).toEqual([
      [
        "/news/like/news%2F1",
        { method: "PUT", body: JSON.stringify({ enabled: true }) },
      ],
      [
        "/news/like/news%2F1",
        { method: "PUT", body: JSON.stringify({ enabled: false }) },
      ],
    ]);
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalledWith(
      expect.stringMatching(/^\/user-mood-entity\//),
      expect.anything(),
    );
  });

  it("watches an item then opens the shared drawer, reopens it without toggling, and reflects stopping the watch", async () => {
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      refreshProfile,
      profile: { User_watch: [] },
    });
    fetchBackendWithAuthMock.mockResolvedValue({});
    const events: unknown[] = [];
    const listener = (event: Event) =>
      events.push((event as CustomEvent).detail);
    window.addEventListener("entity-social-count-change", listener);
    try {
      render(<EntitySocialActions entityId="item-1" entityType="item" />);
      fireEvent.click(screen.getByRole("button", { name: /Watch/ }));
      await waitFor(() =>
        expect(
          screen.getByRole("dialog", { name: "Watched" }),
        ).toBeInTheDocument(),
      );
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-watch/watch",
        {
          method: "PUT",
          body: JSON.stringify({ id: "item-1", type: "item", enabled: true }),
        },
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Close watch drawer" }),
      );
      fireEvent.click(screen.getByRole("button", { name: /Watched/ }));
      expect(
        screen.getByRole("dialog", { name: "Watched" }),
      ).toBeInTheDocument();
      expect(fetchBackendWithAuthMock).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Stop watching" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Watch/ })).toHaveTextContent(
        "Watch",
      );
      expect(events).toEqual([
        { entityId: "item-1", entityType: "item", watchDelta: 1 },
        { entityId: "item-1", entityType: "item", watchDelta: -1 },
      ]);
    } finally {
      window.removeEventListener("entity-social-count-change", listener);
    }
  });
});

describe("EntityImageAssociationField", () => {
  beforeEach(() => {
    messageErrorMock.mockReset();
    uploadBeforeResults.length = 0;
  });

  it("validates uploads, handles file additions/removals, external URLs, Enter key, and maxCount", () => {
    const onChange = vi.fn();
    const initialFiles: UploadFile[] = [
      {
        uid: "existing-1",
        name: "existing.png",
        status: "done",
        url: "https://cdn.example.com/existing.png",
      },
    ];

    const { rerender } = render(
      <EntityImageAssociationField
        label="Product photos"
        hint="Add at least one image."
        fileList={initialFiles}
        onChange={onChange}
        maxCount={2}
      />,
    );

    expect(screen.getByText("Product photos")).toBeInTheDocument();
    expect(screen.getByText("Add at least one image.")).toBeInTheDocument();
    expect(screen.getByText("Upload image")).toBeInTheDocument();

    // Non-image upload -> error & LIST_IGNORE
    fireEvent.click(screen.getByTestId("upload-bad-type"));
    expect(messageErrorMock).toHaveBeenCalledWith("Only image files are allowed.");
    expect(uploadBeforeResults[0]).toBe("__LIST_IGNORE__");

    // Oversized image -> error & LIST_IGNORE
    fireEvent.click(screen.getByTestId("upload-too-large"));
    expect(messageErrorMock).toHaveBeenCalledWith("Images must be 5MB or smaller.");
    expect(uploadBeforeResults[1]).toBe("__LIST_IGNORE__");

    // Valid image -> returns false & calls onChange
    fireEvent.click(screen.getByTestId("upload-valid-image"));
    expect(uploadBeforeResults[2]).toBe(false);
    expect(onChange).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ uid: "existing-1" }),
        expect.objectContaining({ uid: "local-photo" }),
      ]),
    );

    // Remove existing image
    fireEvent.click(screen.getByTestId("remove-existing-1"));
    expect(onChange).toHaveBeenLastCalledWith([]);

    // Blank external URL -> ignored
    const urlInput = screen.getByTestId("external-url-input");
    fireEvent.change(urlInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Add URL" }));
    expect(messageErrorMock).toHaveBeenCalledTimes(2);

    // Invalid external URL -> error
    fireEvent.change(urlInput, { target: { value: "ftp://invalid.local/img.png" } });
    fireEvent.click(screen.getByRole("button", { name: "Add URL" }));
    expect(messageErrorMock).toHaveBeenCalledWith("Enter a valid image URL.");

    // Valid external URL via Enter key
    fireEvent.change(urlInput, { target: { value: "https://cdn.example.com/banner.jpg" } });
    fireEvent.keyDown(urlInput, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://cdn.example.com/banner.jpg" }),
      ]),
    );
    expect(urlInput).toHaveValue("");

    // Reaching maxCount hides the upload slot
    rerender(
      <EntityImageAssociationField
        label="Product photos"
        fileList={[
          initialFiles[0],
          { uid: "second-2", name: "two.png", status: "done", url: "https://cdn.example.com/2.png" },
        ]}
        onChange={onChange}
        maxCount={2}
      />,
    );
    expect(screen.queryByText("Upload image")).not.toBeInTheDocument();
  });
});

describe("RequestPageClient", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    consoleErrorSpy.mockRestore();
  });

  it("shows signed-out empty state and sign-in prompt, falling back to 'others' for unknown types", async () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });
    const reqMessages = getAppMessages("en").request;

    render(<RequestPageClient initialType="non-existent-type" />);

    expect(screen.getByTestId("page-intro")).toHaveTextContent(reqMessages.title);
    expect(screen.getByRole("link", { name: reqMessages.openLogin })).toHaveAttribute("href", "/login");
    expect(screen.getByTestId("select-type")).toHaveValue("others");
    expect(screen.getByTestId("table-empty")).toHaveTextContent(reqMessages.emptySignedOut);
    expect(screen.getByRole("button", { name: reqMessages.submit })).toBeDisabled();
  });

  it("loads request history, searches brands in family mode, submits requests, and handles errors", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    const reqMessages = getAppMessages("en").request;

    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/request/get") {
        return {
          data: [
            {
              pkey: "req-1",
              type: "item",
              completed: true,
              description: "Add new OLED monitor",
              reviewer_comment: "Added!",
            },
            {
              pkey: "req-2",
              completed: false,
              reviewer_comment: "   ",
            },
          ],
        };
      }
      if (path === "/search/brand") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (body.name === "failbrand") {
          throw new Error("brand search failed");
        }
        return {
          data: [{ pkey: "brand-sony", name: "Sony" }],
        };
      }
      if (path === "/request/create") {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (String(body.description).includes("TRIGGER_FAIL")) {
          throw new Error("create failed");
        }
        return { data: { pkey: "req-new" } };
      }
      return { data: null };
    });

    render(<RequestPageClient initialType="family" />);

    await waitFor(() => {
      expect(screen.getByTestId("requests-table")).toBeInTheDocument();
    });

    // Verify rendered table columns for both complete & sparse records
    expect(screen.getByText("Add new OLED monitor")).toBeInTheDocument();
    expect(screen.getByText("Added!")).toBeInTheDocument();
    expect(screen.getByText(reqMessages.completed)).toBeInTheDocument();
    expect(screen.getByText(reqMessages.inReview)).toBeInTheDocument();
    expect(screen.getByText(reqMessages.unknown)).toBeInTheDocument();
    expect(screen.getByText(reqMessages.noDescription)).toBeInTheDocument();
    expect(screen.getByText(reqMessages.noReviewerComment)).toBeInTheDocument();

    // Brand search debounce: short query (<3) does not call /search/brand
    const brandSearchInput = screen.getByTestId("search-brand");
    fireEvent.change(brandSearchInput, { target: { value: "so" } });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(
      fetchBackendWithAuthMock.mock.calls.some((call) => call[0] === "/search/brand"),
    ).toBe(false);

    // Valid search (>=3 chars) calls /search/brand
    fireEvent.change(brandSearchInput, { target: { value: "son" } });
    await waitFor(
      () => {
        expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
          "/search/brand",
          expect.objectContaining({ method: "POST" }),
        );
      },
      { timeout: 1000 },
    );

    const brandSelect = screen.getByTestId("select-brand");
    await waitFor(() => {
      expect(brandSelect.querySelector('option[value="brand-sony"]')).not.toBeNull();
    });

    // Error search logs cleanly without crashing
    fireEvent.change(brandSearchInput, { target: { value: "failbrand" } });
    await waitFor(
      () => {
        expect(consoleErrorSpy).toHaveBeenCalled();
      },
      { timeout: 1000 },
    );

    // Select brand & submit family request
    fireEvent.change(brandSelect, { target: { value: "brand-sony" } });
    fireEvent.change(screen.getByTestId("textarea-description"), {
      target: { value: "Add Bravia TV family" },
    });
    fireEvent.click(screen.getByRole("button", { name: reqMessages.submit }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith(reqMessages.submitSuccess);

    // Switch type away from family -> hides brand select
    fireEvent.change(screen.getByTestId("select-type"), { target: { value: "others" } });
    expect(screen.queryByTestId("select-brand")).not.toBeInTheDocument();

    // Submit failure path
    fireEvent.change(screen.getByTestId("textarea-description"), {
      target: { value: "TRIGGER_FAIL" },
    });
    fireEvent.click(screen.getByRole("button", { name: reqMessages.submit }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(reqMessages.submitError);
    });
  });

  it("handles history load failure and hides intro/history when disabled", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    const reqMessages = getAppMessages("en").request;
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("history error"));

    render(<RequestPageClient initialType="item" showIntro={false} showHistory={false} />);

    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();
    expect(screen.queryByText(reqMessages.recentRequests)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith(reqMessages.historyLoadError);
    });
  });
});
