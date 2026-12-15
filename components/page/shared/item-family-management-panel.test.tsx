import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendHttpError } from "@/lib/auth-backend-client";
import {
  type DraftItemFamily,
  ItemFamilyManagementPanel,
} from "./item-family-management-panel";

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

  const InputBase = ({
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

  const TextArea = ({
    value,
    onChange,
    placeholder,
    rows,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
    placeholder?: string;
    rows?: number;
    "data-field"?: string;
  }) => (
    <textarea
      id={dataField}
      data-testid={dataField ? `textarea-${dataField}` : undefined}
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
    />
  );

  const Input = Object.assign(InputBase, { TextArea });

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

describe("ItemFamilyManagementPanel", () => {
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

  it("returns null for unauthorized users in persisted mode and signed-out users in draft mode", () => {
    useAuthMock.mockReturnValue({ profile: regularProfile });
    const { container, rerender } = render(
      <ItemFamilyManagementPanel mode="persisted" brandId="brand-1" families={[]} />,
    );
    expect(container.firstChild).toBeNull();

    useAuthMock.mockReturnValue({ profile: null });
    rerender(<ItemFamilyManagementPanel mode="draft" families={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders empty state and hierarchical persisted families including orphaned parents", () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });

    const { rerender } = render(
      <ItemFamilyManagementPanel
        brandId="brand-1"
        families={[]}
        emptyMessage="No families yet."
      />,
    );
    expect(screen.getByText("No families yet.")).toBeInTheDocument();

    rerender(
      <ItemFamilyManagementPanel
        brandId="brand-1"
        families={[
          { pkey: "fam-root", name: "Audio", description: "All audio gear", parent_pkey: null },
          { pkey: "fam-child", name: "Headphones", parent_pkey: "fam-root" },
          { pkey: "fam-grandchild", name: "In-Ear", parent_pkey: "fam-child" },
          { pkey: "fam-orphan", name: "Legacy Line", parent_pkey: "missing-parent" },
          { name: "No ID record" },
        ]}
      />,
    );

    expect(screen.getByText("Audio")).toBeInTheDocument();
    expect(screen.getByText("All audio gear")).toBeInTheDocument();
    expect(screen.getByText("Headphones")).toBeInTheDocument();
    expect(screen.getByText("Parent: Audio")).toBeInTheDocument();
    expect(screen.getByText("Parent: Headphones")).toBeInTheDocument();
    expect(screen.getByText("Legacy Line")).toBeInTheDocument();
    expect(screen.getByText("Parent: Unknown")).toBeInTheDocument();
    expect(screen.queryByText("No ID record")).not.toBeInTheDocument();
  });

  it("creates, edits (excluding descendants from parent options), and deletes persisted families", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { ok: true } });

    render(
      <ItemFamilyManagementPanel
        brandId="brand-1"
        selectedFamilyId="fam-root"
        families={[
          { pkey: "fam-root", name: "Audio", description: "Main line", parent_pkey: null },
          { pkey: "fam-child", name: "Headphones", parent_pkey: "fam-root" },
          { pkey: "fam-grandchild", name: "Earbuds", parent_pkey: "fam-child" },
          { pkey: "fam-other", name: "Cameras", parent_pkey: null },
        ]}
      />,
    );

    // Create new family (pre-filled parent with selectedFamilyId)
    fireEvent.click(screen.getByRole("button", { name: "Add family" }));
    expect(screen.getByRole("dialog", { name: "Add product family" })).toBeInTheDocument();
    expect(screen.getByTestId("select-parent_pkey")).toHaveValue("fam-root");

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "  Speakers  " } });
    fireEvent.change(screen.getByTestId("textarea-description"), {
      target: { value: "  Home speakers  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create family" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/family",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            pkey: null,
            brand: "brand-1",
            name: "Speakers",
            description: "Home speakers",
            parent_pkey: "fam-root",
          }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family created.");
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);

    // Edit fam-root -> parentOptions must exclude fam-root, fam-child, fam-grandchild, keeping only fam-other
    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    fireEvent.click(editButtons[0]);
    expect(screen.getByRole("dialog", { name: "Edit product family" })).toBeInTheDocument();

    const parentSelect = screen.getByTestId("select-parent_pkey") as HTMLSelectElement;
    const optionValues = Array.from(parentSelect.options).map((option) => option.value);
    expect(optionValues).toContain("fam-other");
    expect(optionValues).not.toContain("fam-root");
    expect(optionValues).not.toContain("fam-child");
    expect(optionValues).not.toContain("fam-grandchild");

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Pro Audio" } });
    fireEvent.change(parentSelect, { target: { value: "fam-other" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/family",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({
            pkey: "fam-root",
            brand: "brand-1",
            name: "Pro Audio",
            description: "Main line",
            parent_pkey: "fam-other",
          }),
        }),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family updated.");
    expect(routerRefreshMock).toHaveBeenCalledTimes(2);

    // Open and cancel modal
    fireEvent.click(screen.getByRole("button", { name: "Add family" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Delete selectedFamilyId -> navigates back to brand family root and refreshes
    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Audio?" }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/family/fam-root", {
        method: "DELETE",
      });
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family removed.");
    expect(routerPushMock).toHaveBeenCalledWith("/brand-detail/brand-1/family", { scroll: false });
    expect(routerRefreshMock).toHaveBeenCalledTimes(3);
  });

  it("handles persisted save and delete errors for 4xx and 5xx responses", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 400,
          statusText: "Bad Request",
          path: "/family",
          payload: { message: "Duplicate family name" },
        }),
      )
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 500,
          statusText: "Server Error",
          path: "/family/fam-1",
          payload: { message: "Database unavailable" },
        }),
      );

    render(
      <ItemFamilyManagementPanel
        brandId="brand-1"
        families={[{ pkey: "fam-1", name: "Vacuums" }]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Add family" }));
    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Vacuums" } });
    fireEvent.click(screen.getByRole("button", { name: "Create family" }));

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Duplicate family name");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Vacuums?" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Database unavailable");
    });
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it("supports adding, editing, and removing draft families with child promotion", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile });
    const onDraftFamiliesChange = vi.fn();

    const initialDrafts: DraftItemFamily[] = [
      {
        client_id: "draft-1",
        name: "Kitchen",
        description: "Appliances",
        parent_client_id: null,
      },
      {
        client_id: "draft-2",
        name: "Blenders",
        description: "",
        parent_client_id: "draft-1",
      },
    ];

    render(
      <ItemFamilyManagementPanel
        mode="draft"
        families={initialDrafts}
        onDraftFamiliesChange={onDraftFamiliesChange}
      />,
    );

    // Add draft family
    fireEvent.click(screen.getByRole("button", { name: "Add family" }));
    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Toasters" } });
    fireEvent.change(screen.getByTestId("select-parent_pkey"), { target: { value: "draft-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Create family" }));

    await waitFor(() => {
      expect(onDraftFamiliesChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ client_id: "draft-1" }),
          expect.objectContaining({
            name: "Toasters",
            parent_client_id: "draft-1",
          }),
        ]),
      );
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family added.");

    // Edit draft-2
    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    fireEvent.click(editButtons[1]);
    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "High-Speed Blenders" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onDraftFamiliesChange).toHaveBeenLastCalledWith([
        initialDrafts[0],
        {
          client_id: "draft-2",
          name: "High-Speed Blenders",
          description: "",
          parent_client_id: "draft-1",
        },
      ]);
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family updated.");

    // Remove draft-1 -> promotes draft-2 to parent_client_id: null
    fireEvent.click(screen.getByRole("button", { name: "confirm-Remove Kitchen?" }));
    await waitFor(() => {
      expect(onDraftFamiliesChange).toHaveBeenLastCalledWith([
        {
          client_id: "draft-2",
          name: "Blenders",
          description: "",
          parent_client_id: null,
        },
      ]);
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Product family removed.");
  });

  it("stays silent on validation failure and guards double submits", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile });
    fetchBackendWithAuthMock.mockResolvedValue({
      data: { pkey: "fam-new", name: "Speakers" },
    });

    render(
      <ItemFamilyManagementPanel brandId="brand-1" families={[]} />,
    );

    // Empty name: validation rejects, no request goes out, editor stays open
    fireEvent.click(screen.getByRole("button", { name: "Add family" }));
    fireEvent.click(screen.getByRole("button", { name: "Create family" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(
      fetchBackendWithAuthMock.mock.calls.filter(([path]) => path === "/family"),
    ).toHaveLength(0);
    expect(screen.getByRole("dialog", { name: "Add product family" })).toBeInTheDocument();

    // Valid name with a slow request: the second OK click is ignored
    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "Speakers" },
    });
    let releaseCreate: ((value: unknown) => void) | undefined;
    fetchBackendWithAuthMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseCreate = resolve;
        }),
    );
    const okButton = screen.getByRole("button", { name: "Create family" });
    fireEvent.click(okButton);
    fireEvent.click(okButton);
    await waitFor(() => {
      expect(releaseCreate).toBeDefined();
    });
    act(() => {
      releaseCreate?.({ data: { pkey: "fam-new", name: "Speakers" } });
    });
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Product family created.");
    });
    expect(
      fetchBackendWithAuthMock.mock.calls.filter(([path]) => path === "/family"),
    ).toHaveLength(1);
  });
});
