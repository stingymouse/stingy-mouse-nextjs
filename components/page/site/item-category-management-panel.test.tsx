import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendHttpError } from "@/lib/auth-backend-client";
import { ItemCategoryManagementPanel } from "./item-category-management-panel";

type FormRule = {
  required?: boolean;
  message?: string;
};

type MockFormInstance<T extends Record<string, unknown> = Record<string, unknown>> = {
  getFieldValue: (name: string) => unknown;
  getFieldsValue: () => T;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldsValue: (values: Partial<T>) => void;
  resetFields: () => void;
  validateFields: () => Promise<T>;
  __subscribe: (listener: () => void) => () => void;
  __registerRule: (name: string, rules?: FormRule[]) => () => void;
};

const {
  useAuthMock,
  routerPushMock,
  routerRefreshMock,
  fetchBackendWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerPushMock: vi.fn(),
  routerRefreshMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
}));

vi.mock("antd", () => {
  const FormContext = React.createContext<MockFormInstance | null>(null);

  function createMockForm<T extends Record<string, unknown>>(): MockFormInstance<T> {
    let values: Record<string, unknown> = {};
    const listeners = new Set<() => void>();
    const rulesMap = new Map<string, FormRule[]>();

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
      validateFields: async () => {
        const errors: Array<{ name: string[]; errors: string[] }> = [];
        for (const [field, rules] of rulesMap.entries()) {
          const val = values[field];
          for (const rule of rules) {
            if (rule.required && (val === undefined || val === null || String(val).trim() === "")) {
              errors.push({ name: [field], errors: [rule.message ?? `${field} is required`] });
            }
          }
        }
        if (errors.length > 0) {
          throw { errorFields: errors };
        }
        return { ...values } as T;
      },
      __subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      __registerRule: (name, rules) => {
        if (rules && rules.length > 0) {
          rulesMap.set(name, rules);
        }
        return () => {
          rulesMap.delete(name);
        };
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

  const FormComponent = ({
    form,
    children,
  }: {
    form?: MockFormInstance;
    children?: React.ReactNode;
  }) => <FormContext.Provider value={form ?? null}><form>{children}</form></FormContext.Provider>;

  const FormItem = ({
    name,
    label,
    rules,
    children,
  }: {
    name?: string;
    label?: React.ReactNode;
    rules?: FormRule[];
    children?: React.ReactNode;
  }) => {
    const form = React.useContext(FormContext);
    const [, setTick] = React.useState(0);

    React.useEffect(() => {
      if (!form) {
        return;
      }
      return form.__subscribe(() => setTick((count) => count + 1));
    }, [form]);

    React.useEffect(() => {
      if (!form || !name) {
        return;
      }
      return form.__registerRule(name, rules);
    }, [form, name, rules]);

    let control = children;
    if (name && form && React.isValidElement<Record<string, unknown>>(children)) {
      const value = form.getFieldValue(name);
      control = React.cloneElement(children, {
        value: value ?? "",
        "data-field": name,
        onChange: (eventOrValue: unknown) => {
          if (
            eventOrValue &&
            typeof eventOrValue === "object" &&
            "target" in eventOrValue &&
            eventOrValue.target &&
            typeof eventOrValue.target === "object"
          ) {
            const target = eventOrValue.target as { value?: unknown };
            form.setFieldValue(name, target.value);
          } else {
            form.setFieldValue(name, eventOrValue);
          }
        },
      });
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
  });

  const Input = ({
    value,
    onChange,
    placeholder,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    placeholder?: string;
    "data-field"?: string;
  }) => (
    <input
      id={dataField}
      data-testid={dataField ? `input-${dataField}` : undefined}
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
    />
  );

  const Select = ({
    value,
    onChange,
    options = [],
    placeholder,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: (val: string | undefined) => void;
    options?: Array<{ label: string; value: string }>;
    placeholder?: string;
    "data-field"?: string;
  }) => (
    <select
      id={dataField}
      data-testid={dataField ? `select-${dataField}` : undefined}
      value={value ?? ""}
      aria-label={placeholder}
      onChange={(event) => onChange?.(event.target.value || undefined)}
    >
      <option value="">{placeholder ?? ""}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  const Modal = ({
    open,
    title,
    okText,
    onOk,
    onCancel,
    children,
  }: {
    open?: boolean;
    title?: React.ReactNode;
    okText?: React.ReactNode;
    onOk?: () => void;
    onCancel?: () => void;
    children?: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-label={typeof title === "string" ? title : "modal"}>
        <h3>{title}</h3>
        {children}
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" onClick={onOk}>
          {okText ?? "OK"}
        </button>
      </div>
    ) : null;

  const Popconfirm = ({
    title,
    description,
    okText,
    onConfirm,
    children,
  }: {
    title?: React.ReactNode;
    description?: React.ReactNode;
    okText?: React.ReactNode;
    onConfirm?: () => void;
    children?: React.ReactNode;
  }) => (
    <div data-popconfirm-title={String(title ?? "")} data-popconfirm-desc={String(description ?? "")}>
      {children}
      <button type="button" aria-label={`confirm-${String(title ?? "")}`} onClick={onConfirm}>
        {okText ?? "Confirm"}
      </button>
    </div>
  );

  const Button = ({
    children,
    onClick,
    loading,
  }: {
    children?: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    loading?: boolean;
  }) => (
    <button type="button" onClick={onClick} data-loading={loading ? "true" : "false"}>
      {children}
    </button>
  );

  const antdMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
  };

  return {
    App: {
      useApp: () => ({
        message: antdMessage,
      }),
    },
    Button,
    Form,
    Input,
    Modal,
    Popconfirm,
    Select,
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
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

const CATEGORIES = [
  { pkey: "cat-root", name: "Electronics", parent_pkey: null },
  { pkey: "cat-child", name: "Cameras", parent_pkey: "cat-root" },
  { pkey: "cat-grand", name: "Digital cameras", parent_pkey: "cat-child" },
  { pkey: "cat-other", name: "Deals", parent_pkey: null },
];

describe("ItemCategoryManagementPanel", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    routerPushMock.mockReset();
    routerRefreshMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("hides the panel from regular users and signed-out visitors", () => {
    useAuthMock.mockReturnValue({ profile: regularProfile });
    const regular = render(
      <ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />,
    );
    expect(regular.container.firstChild).toBeNull();

    useAuthMock.mockReturnValue({ profile: null });
    const anon = render(
      <ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />,
    );
    expect(anon.container.firstChild).toBeNull();
  });

  it("renders the management card with an indented category tree for moderators", () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });

    render(
      <ItemCategoryManagementPanel
        siteId="site-1"
        categories={CATEGORIES}
        selectedCategoryId="cat-child"
      />,
    );

    expect(screen.getByText("Category management")).toBeInTheDocument();
    expect(
      screen.getByText("Add, rename, reorganize, or remove categories for this site."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add category" })).toBeInTheDocument();
    expect(screen.getByText("Electronics")).toBeInTheDocument();
    expect(screen.getByText("Cameras")).toBeInTheDocument();
    expect(screen.getByText("Digital cameras")).toBeInTheDocument();
    expect(screen.getByText("Deals")).toBeInTheDocument();
    expect(screen.getByText(/Parent: Electronics/)).toBeInTheDocument();
    expect(screen.getByText(/Parent: Cameras/)).toBeInTheDocument();
    expect(screen.getByText("Cameras")).toHaveAttribute(
      "style",
      "padding-left: 1.25rem;",
    );
    expect(screen.getByText("Digital cameras")).toHaveAttribute(
      "style",
      "padding-left: 2.5rem;",
    );
  });

  it("shows the empty state when no categories exist", () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });

    render(<ItemCategoryManagementPanel siteId="site-1" categories={[]} />);

    expect(
      screen.getByText("No categories are available for this site yet."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
  });

  it("creates a category through POST and refreshes the page", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "cat-new" } });

    render(<ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />);

    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    expect(screen.getByRole("dialog", { name: "Add category" })).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "  Laptops  " },
    });
    fireEvent.change(screen.getByTestId("select-parent_pkey"), {
      target: { value: "cat-root" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create category" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/category",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body).toEqual({
      pkey: null,
      site: "site-1",
      name: "Laptops",
      parent_pkey: "cat-root",
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Category created.");
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it("updates a category through PUT and excludes self and descendants from parent options", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "cat-child" } });

    render(
      <ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    expect(screen.getByRole("dialog", { name: "Edit category" })).toBeInTheDocument();
    expect(screen.getByTestId("input-name")).toHaveValue("Cameras");

    const parentSelect = screen.getByTestId("select-parent_pkey") as HTMLSelectElement;
    const optionValues = Array.from(parentSelect.options).map((option) => option.value);
    expect(optionValues).toContain("cat-root");
    expect(optionValues).toContain("cat-other");
    expect(optionValues).not.toContain("cat-child");
    expect(optionValues).not.toContain("cat-grand");

    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "Cameras & photos" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/category",
        expect.objectContaining({ method: "PUT" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body).toEqual({
      pkey: "cat-child",
      site: "site-1",
      name: "Cameras & photos",
      parent_pkey: "cat-root",
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Category updated.");
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it("deletes a category, redirects off the selected one, and refreshes", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { deleted: true } });

    render(
      <ItemCategoryManagementPanel
        siteId="site-1"
        categories={CATEGORIES}
        selectedCategoryId="cat-child"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Cameras?" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/category/cat-child",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Category removed.");
    expect(routerPushMock).toHaveBeenCalledWith("/site-detail/site-1/categories", {
      scroll: false,
    });
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it("surfaces 4xx save errors without console noise and logs 5xx failures", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 400,
          statusText: "Bad Request",
          path: "/category",
          payload: { message: "Duplicate category name" },
        }),
      )
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 500,
          statusText: "Server Error",
          path: "/category",
          payload: { message: "Database unavailable" },
        }),
      );

    render(<ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />);

    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "Cameras" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create category" }));

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Duplicate category name");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Create category" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Database unavailable");
    });
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it("blocks submission while the category name is empty", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });

    render(<ItemCategoryManagementPanel siteId="site-1" categories={CATEGORIES} />);

    fireEvent.click(screen.getByRole("button", { name: "Add category" }));
    fireEvent.click(screen.getByRole("button", { name: "Create category" }));

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Add category" })).toBeInTheDocument();
    });
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
    expect(messageSuccessMock).not.toHaveBeenCalled();
  });
});