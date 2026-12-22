import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadFile } from "antd";

import type { DraftItemFamily } from "@/components/page/shared/item-family-management-panel";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import { BackendHttpError } from "@/lib/auth-backend-client";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrandSavePageClient } from "./brand-save-page-client";

type FormRule = {
  required?: boolean;
  message?: string;
};

type MockFormInstance<T extends Record<string, unknown> = Record<string, unknown>> = {
  getFieldValue: (name: string) => unknown;
  getFieldsValue: (all?: boolean) => T;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldsValue: (values: Partial<T>) => void;
  resetFields: () => void;
  validateFields: () => Promise<T>;
  __subscribe: (listener: () => void) => () => void;
  __registerRule: (name: string, rules?: FormRule[]) => () => void;
};

const {
  useAuthMock,
  fetchBackendWithAuthMock,
  uploadManagedImagesMock,
  messageSuccessMock,
  messageErrorMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  uploadManagedImagesMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
}));

vi.mock("antd", () => {
  const FormContext = React.createContext<{
    form: MockFormInstance | null;
    disabled?: boolean;
  }>({ form: null });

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
    disabled,
    children,
  }: {
    form?: MockFormInstance;
    disabled?: boolean;
    children?: React.ReactNode;
  }) => (
    <FormContext.Provider value={{ form: form ?? null, disabled }}>
      <form>{children}</form>
    </FormContext.Provider>
  );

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
    const { form, disabled } = React.useContext(FormContext);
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
        disabled,
        "data-field": name,
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
          form.setFieldValue(name, event.target.value);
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
    disabled,
    placeholder,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    disabled?: boolean;
    placeholder?: string;
    "data-field"?: string;
  }) => (
    <input
      id={dataField}
      data-testid={dataField ? `input-${dataField}` : undefined}
      value={value ?? ""}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder}
    />
  );

  const Button = ({
    children,
    onClick,
    disabled,
    loading,
  }: {
    children?: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
    loading?: boolean;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-loading={loading ? "true" : "false"}
    >
      {children}
    </button>
  );

  const Result = ({
    title,
    subTitle,
    extra,
  }: {
    title?: React.ReactNode;
    subTitle?: React.ReactNode;
    extra?: React.ReactNode[];
  }) => (
    <div data-testid="save-result">
      <h3>{title}</h3>
      <p>{subTitle}</p>
      <div>{extra}</div>
    </div>
  );

  const Steps = ({
    current,
    items = [],
  }: {
    current?: number;
    items?: Array<{ title: string }>;
  }) => (
    <div data-testid="save-steps" data-current={String(current ?? 0)}>
      {items.map((item) => item.title).join(" > ")}
    </div>
  );

  const antdMessage = {
    success: messageSuccessMock,
    error: messageErrorMock,
  };

  return {
    App: {
      useApp: () => ({ message: antdMessage }),
    },
    Button,
    Form,
    Input,
    Result,
    Spin: () => <div data-testid="brand-loading-spinner">Loading</div>,
    Steps,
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

vi.mock("@/components/page/shared/page-intro", () => ({
  PageIntro: ({ title, description }: { title: string; description: string }) => (
    <div data-testid="page-intro">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("@/components/page/brand/brand-detail-page", () => ({
  BrandDetailPage: ({
    entity,
    families,
    currentView,
    selectedFamilyId,
  }: {
    entity: EntityRecord;
    families: EntityRecord[];
    currentView: string;
    selectedFamilyId: string | null;
  }) => (
    <div data-testid="brand-preview">
      <span data-testid="preview-name">{String(entity.name ?? "")}</span>
      <span data-testid="preview-image">{String(entity.image ?? "")}</span>
      <span data-testid="preview-view">{currentView}</span>
      <span data-testid="preview-family-count">{families.length}</span>
      <span data-testid="preview-selected-family">{selectedFamilyId ?? ""}</span>
    </div>
  ),
}));

vi.mock("@/components/page/shared/entity-image-association-field", () => ({
  EntityImageAssociationField: ({
    fileList,
    onChange,
  }: {
    fileList: UploadFile[];
    onChange: (files: UploadFile[]) => void;
  }) => (
    <div data-testid="brand-image-field">
      <span data-testid="brand-image-count">{fileList.length}</span>
      <button
        type="button"
        data-testid="attach-local-image"
        onClick={() => {
          const file = new File(["img"], "logo.png", { type: "image/png" });
          onChange([
            {
              uid: "local-1",
              name: "logo.png",
              status: "done",
              originFileObj: file as UploadFile["originFileObj"],
            },
          ]);
        }}
      >
        Attach local image
      </button>
    </div>
  ),
}));

vi.mock("@/components/page/shared/item-family-management-panel", () => ({
  ItemFamilyManagementPanel: ({
    families,
    onDraftFamiliesChange,
  }: {
    families: DraftItemFamily[];
    onDraftFamiliesChange?: (next: DraftItemFamily[]) => void;
  }) => (
    <div data-testid="draft-family-panel">
      <span data-testid="draft-family-count">{families.length}</span>
      <button
        type="button"
        data-testid="stage-draft-families"
        onClick={() =>
          onDraftFamiliesChange?.([
            {
              client_id: "fam-a",
              name: "Keyboards",
              description: "Mechanical keyboards",
              parent_client_id: null,
            },
            {
              client_id: "fam-b",
              name: "60% Boards",
              description: "",
              parent_client_id: "fam-a",
            },
            {
              client_id: "fam-c",
              name: "Orphan Line",
              parent_client_id: "missing-parent",
            },
          ])
        }
      >
        Stage families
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
  };
});

vi.mock("@/lib/entity-image-files", async () => {
  const actual = await vi.importActual<typeof import("@/lib/entity-image-files")>(
    "@/lib/entity-image-files",
  );
  return {
    ...actual,
    uploadManagedImages: (...args: unknown[]) => uploadManagedImagesMock(...args),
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

describe("BrandSavePageClient", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  let createObjectUrlSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectUrlSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    uploadManagedImagesMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    uploadManagedImagesMock.mockResolvedValue([]);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:http://localhost/brand-logo");
    revokeObjectUrlSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it("disables creation and shows sign-in prompt when unauthenticated", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(
      <BrandSavePageClient
        extraContent={<div data-testid="extra-slot">Extra guidance</div>}
        footerAction={<span data-testid="footer-slot">Cancel</span>}
      />,
    );

    expect(screen.getByTestId("page-intro")).toHaveTextContent("Create brand");
    expect(screen.getByText(/Sign in with a moderator or admin account/i)).toBeInTheDocument();
    expect(screen.getByTestId("extra-slot")).toBeInTheDocument();
    expect(screen.getByTestId("footer-slot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("supports multi-step create with local image preview, draft families, and reset", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/razer.png"]);
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "brand-101" } });

    const onSubmitted = vi.fn();
    const onViewBrand = vi.fn();

    render(<BrandSavePageClient onSubmitted={onSubmitted} onViewBrand={onViewBrand} />);

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "  Razer  " } });
    fireEvent.change(screen.getByTestId("input-url"), {
      target: { value: "  https://razer.com  " },
    });
    fireEvent.change(screen.getByTestId("input-wiki_query_title"), {
      target: { value: "Razer Inc." },
    });
    fireEvent.change(screen.getByTestId("input-crunchbase_query_title"), {
      target: { value: "Razer" },
    });
    fireEvent.click(screen.getByTestId("attach-local-image"));
    fireEvent.click(screen.getByTestId("stage-draft-families"));

    expect(screen.getByTestId("draft-family-count")).toHaveTextContent("3");
    expect(createObjectUrlSpy).toHaveBeenCalled();

    // Advance to step 1 (Preview)
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByTestId("brand-preview")).toBeInTheDocument();
    });

    expect(screen.getByTestId("preview-name")).toHaveTextContent("Razer");
    expect(screen.getByTestId("preview-image")).toHaveTextContent(
      "blob:http://localhost/brand-logo",
    );
    expect(screen.getByTestId("preview-view")).toHaveTextContent("family");
    expect(screen.getByTestId("preview-family-count")).toHaveTextContent("3");
    expect(screen.getByTestId("preview-selected-family")).toHaveTextContent("fam-a");

    // Step back to step 0 and forward again
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByTestId("input-name")).toHaveValue("  Razer  ");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create brand" })).toBeInTheDocument();
    });

    // Submit create
    fireEvent.click(screen.getByRole("button", { name: "Create brand" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/brand",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const postBody = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(postBody).toEqual({
      name: "Razer",
      url: "https://razer.com",
      image: "https://cdn.example.com/razer.png",
      wiki_query_title: "Razer Inc.",
      crunchbase_query_title: "Razer",
      published: true,
      families: [
        {
          client_id: "fam-a",
          name: "Keyboards",
          description: "Mechanical keyboards",
          parent_client_id: "",
        },
        {
          client_id: "fam-b",
          name: "60% Boards",
          description: "",
          parent_client_id: "fam-a",
        },
        {
          client_id: "fam-c",
          name: "Orphan Line",
          description: "",
          parent_client_id: "missing-parent",
        },
      ],
    });

    expect(onSubmitted).toHaveBeenCalledWith("brand-101");
    expect(messageSuccessMock).toHaveBeenCalledWith("Brand created.");
    expect(screen.getByTestId("save-result")).toHaveTextContent("Brand saved");

    const viewLink = screen.getByRole("link", { name: "View brand" });
    expect(viewLink).toHaveAttribute("href", "/brand-detail/brand-101");
    fireEvent.click(viewLink);
    expect(onViewBrand).toHaveBeenCalledTimes(1);

    // Reset for another (returns to Step 2: Details in the 4-step workflow)
    fireEvent.click(screen.getByRole("button", { name: "Create another" }));
    expect(screen.getByTestId("save-steps")).toHaveAttribute("data-current", "1");
    expect(screen.getByTestId("brand-image-count")).toHaveTextContent("0");
    expect(screen.getByTestId("draft-family-count")).toHaveTextContent("0");
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:http://localhost/brand-logo");
  });

  it("loads an existing brand in edit mode and submits PUT updates", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "brand-9",
          name: "Logitech",
          url: "https://logitech.com",
          wiki_query_title: "Logitech",
          crunchbase_query_title: "Logitech",
          image: "https://cdn.example.com/logi.png",
        },
      })
      .mockResolvedValueOnce({ pkey: "brand-9" });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/logi.png"]);

    const onSubmitted = vi.fn();

    render(<BrandSavePageClient initialId="brand-9" showIntro={false} onSubmitted={onSubmitted} />);

    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();
    expect(screen.getByTestId("brand-loading-spinner")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Logitech");
    });

    // Draft family panel is hidden in edit mode
    expect(screen.queryByTestId("draft-family-panel")).not.toBeInTheDocument();
    expect(screen.getByTestId("brand-image-count")).toHaveTextContent("1");

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Logitech G" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByTestId("preview-view")).toHaveTextContent("info");
    });

    fireEvent.click(screen.getByRole("button", { name: "Update brand" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/brand",
        expect.objectContaining({ method: "PUT" }),
      );
    });

    const putCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/brand" && (call[1] as RequestInit).method === "PUT",
    );
    const putBody = JSON.parse(String((putCall?.[1] as RequestInit).body));
    expect(putBody.pkey).toBe("brand-9");
    expect(putBody.published).toBe(true);
    expect(putBody.name).toBe("Logitech G");
    expect(onSubmitted).toHaveBeenCalledWith("brand-9");
    expect(messageSuccessMock).toHaveBeenCalledWith("Brand updated.");
    expect(screen.getByTestId("save-result")).toHaveTextContent("Brand updated");
    expect(screen.getByRole("button", { name: "Edit again" })).toBeInTheDocument();
  });

  it("handles edit load failure and null detail response", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("boom"));

    const { unmount } = render(<BrandSavePageClient initialId="brand-bad" />);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load that brand.");
    });
    unmount();

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: null });
    render(<BrandSavePageClient initialId="brand-null" />);
    await waitFor(() => {
      expect(screen.queryByTestId("brand-loading-spinner")).not.toBeInTheDocument();
    });
  });

  it("submits create and change requests in request mode for regular users", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "req-brand-1" } });

    const { unmount } = render(<BrandSavePageClient submissionMode="request" />);

    expect(
      screen.getByText(/submission will be sent as a request for moderator review/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Keychron" } });
    fireEvent.click(screen.getByTestId("stage-draft-families"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Submit brand request" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit brand request" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const createReqBody = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(createReqBody.type).toBe("brand");
    expect(createReqBody.entity_id).toBeNull();
    expect(createReqBody.title).toBe("Request to create: Keychron");
    expect(createReqBody.description).toContain("Product families:");
    expect(createReqBody.description).toContain("- Keyboards | parent: (top level)");
    expect(createReqBody.description).toContain("- 60% Boards | parent: Keyboards");
    expect(createReqBody.description).toContain("- Orphan Line | parent: missing-parent");
    expect(messageSuccessMock).toHaveBeenCalledWith("Brand request submitted.");
    expect(screen.getByRole("button", { name: "Submit another request" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View brand" })).not.toBeInTheDocument();

    unmount();

    // Change request in request mode
    fetchBackendWithAuthMock.mockReset();
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: { pkey: "brand-5", name: "Corsair", url: "https://corsair.com" },
      })
      .mockResolvedValueOnce({ data: { pkey: "req-brand-2" } });

    render(
      <BrandSavePageClient
        initialId="brand-5"
        submissionMode="request"
        submitActionLabel="Send Change Request"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Corsair");
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send Change Request" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Change Request" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const changeReqCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/request/create",
    );
    const changeReqBody = JSON.parse(String((changeReqCall?.[1] as RequestInit).body));
    expect(changeReqBody.entity_id).toBe("brand-5");
    expect(changeReqBody.title).toBe("Request to change: Corsair");
    expect(changeReqBody.description).toContain("Brand id: brand-5");
    expect(changeReqBody.description).toContain("Product families: (none)");
  });

  it("supports autoPublishOnCreate and reports save errors cleanly", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({ id: "brand-auto" })
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 400,
          statusText: "Bad Request",
          path: "/brand",
          payload: { message: "Brand already exists" },
        }),
      );

    render(<BrandSavePageClient autoPublishOnCreate />);

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Auto Brand" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create brand" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Create brand" }));
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Brand created.");
    });
    const firstBody = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(firstBody.published).toBe(true);

    // Reset and trigger failure
    fireEvent.click(screen.getByRole("button", { name: "Create another" }));
    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Failing Brand" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create brand" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Create brand" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Brand already exists");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it("ignores duplicate submit clicks while a submission is in flight", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "brand-dup" } });

    render(<BrandSavePageClient showIntro={false} />);

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Dup Brand" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create brand" })).toBeInTheDocument();
    });

    const submitButton = screen.getByRole("button", { name: "Create brand" });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Brand created.");
    });

    const brandCalls = fetchBackendWithAuthMock.mock.calls.filter(
      (call) => call[0] === "/brand",
    );
    expect(brandCalls).toHaveLength(1);
  });

  it("stays on the form when required fields fail validation", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    render(<BrandSavePageClient showIntro={false} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    });

    expect(screen.getByTestId("input-name")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create brand" })).not.toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
    expect(messageErrorMock).not.toHaveBeenCalled();
    expect(messageSuccessMock).not.toHaveBeenCalled();
  });
});
