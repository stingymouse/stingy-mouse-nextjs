import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadFile } from "antd";

import { BackendHttpError } from "@/lib/auth-backend-client";
import type { EntityRecord } from "@/lib/stingy-mouse-api";
import { SiteSavePageClient } from "./site-save-page-client";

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

  const Checkbox = ({
    value,
    disabled,
    onChange,
    children,
    "data-field": dataField,
  }: {
    value?: unknown;
    disabled?: boolean;
    onChange?: (event: {
      target: { checked: boolean; value: boolean };
    }) => void;
    children?: React.ReactNode;
    "data-field"?: string;
  }) => (
    <label>
      <input
        id={dataField}
        data-testid={dataField ? `checkbox-${dataField}` : undefined}
        type="checkbox"
        checked={value === true}
        disabled={disabled}
        onChange={(event) =>
          onChange?.({
            target: {
              checked: event.target.checked,
              value: event.target.checked,
            },
          })
        }
      />
      {children}
    </label>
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
    Checkbox,
    Form,
    Input,
    Result,
    Spin: () => <div data-testid="site-loading-spinner">Loading</div>,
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

vi.mock("@/components/page/site/site-detail-page", () => ({
  SiteDetailPage: ({ entity }: { entity: EntityRecord }) => (
    <div data-testid="site-preview">
      <span data-testid="preview-name">{String(entity.name ?? "")}</span>
      <span data-testid="preview-url">{String(entity.url ?? "")}</span>
      <span data-testid="preview-image">{String(entity.image ?? "")}</span>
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
    <div data-testid="site-image-field">
      <span data-testid="site-image-count">{fileList.length}</span>
      <button
        type="button"
        data-testid="attach-local-image"
        onClick={() => {
          const file = new File(["site-img"], "site.png", { type: "image/png" });
          onChange([
            {
              uid: "local-site-1",
              name: "site.png",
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

describe("SiteSavePageClient", () => {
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
      .mockReturnValue("blob:http://localhost/site-logo");
    revokeObjectUrlSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it("shows sign-in notice and disables form actions when unauthenticated", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<SiteSavePageClient footerAction={<span data-testid="footer-slot">Back</span>} />);

    expect(screen.getByTestId("page-intro")).toHaveTextContent("Create site");
    expect(screen.getByText(/Sign in with a moderator or admin account/i)).toBeInTheDocument();
    expect(screen.getByTestId("footer-slot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("hydrates from initialDraft, previews local images, submits POST, and resets", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/amazon.png"]);
    fetchBackendWithAuthMock.mockResolvedValue({ data: { id: "site-202" } });

    const onSubmitted = vi.fn();
    const onViewSite = vi.fn();

    render(
      <SiteSavePageClient
        initialDraft={{
          name: "Amazon",
          url: "https://amazon.com",
          wiki_query_title: "Amazon (company)",
          image: "https://cdn.example.com/initial.png",
        }}
        onSubmitted={onSubmitted}
        onViewSite={onViewSite}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Amazon");
    });
    expect(screen.getByTestId("input-url")).toHaveValue("https://amazon.com");
    expect(screen.getByTestId("site-image-count")).toHaveTextContent("1");

    // Replace with local file to exercise temporary object URL lifecycle
    fireEvent.click(screen.getByTestId("attach-local-image"));
    expect(createObjectUrlSpy).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByTestId("site-preview")).toBeInTheDocument();
    });
    expect(screen.getByTestId("preview-name")).toHaveTextContent("Amazon");
    expect(screen.getByTestId("preview-image")).toHaveTextContent(
      "blob:http://localhost/site-logo",
    );

    // Go back and forward again
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByTestId("input-name")).toHaveValue("Amazon");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create site" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Create site" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/site",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body).toEqual({
      name: "Amazon",
      url: "https://amazon.com",
      image: "https://cdn.example.com/amazon.png",
      wiki_query_title: "Amazon (company)",
      no_sales_tax: false,
      published: true,
    });

    expect(onSubmitted).toHaveBeenCalledWith("site-202");
    expect(messageSuccessMock).toHaveBeenCalledWith("Site created.");
    expect(screen.getByTestId("save-result")).toHaveTextContent("Site saved");

    expect(screen.getByRole("link", { name: "View site" })).toHaveAttribute(
      "href",
      "/site-detail/site-202",
    );
    fireEvent.click(screen.getByRole("button", { name: "View site" }));
    expect(onViewSite).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Create another" }));
    expect(screen.getByTestId("save-steps")).toHaveAttribute("data-current", "0");
    expect(screen.getByTestId("site-image-count")).toHaveTextContent("0");
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:http://localhost/site-logo");
  });

  it("loads an existing site in edit mode and updates it with PUT", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "site-7",
          name: "Best Buy",
          website: "https://bestbuy.com",
          wiki_query_title: "Best Buy",
          logo: "https://cdn.example.com/bb.png",
        },
      })
      .mockResolvedValueOnce({ pkey: "site-7" });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/bb.png"]);

    const onSubmitted = vi.fn();

    render(<SiteSavePageClient initialId="site-7" showIntro={false} onSubmitted={onSubmitted} />);

    expect(screen.queryByTestId("page-intro")).not.toBeInTheDocument();
    expect(screen.getByTestId("site-loading-spinner")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Best Buy");
    });
    expect(screen.getByTestId("input-url")).toHaveValue("https://bestbuy.com");
    expect(screen.getByTestId("site-image-count")).toHaveTextContent("1");

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Best Buy US" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Update site" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Update site" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/site",
        expect.objectContaining({ method: "PUT" }),
      );
    });

    const putCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/site" && (call[1] as RequestInit).method === "PUT",
    );
    const putBody = JSON.parse(String((putCall?.[1] as RequestInit).body));
    expect(putBody.pkey).toBe("site-7");
    expect(putBody.published).toBe(true);
    expect(putBody.name).toBe("Best Buy US");
    expect(onSubmitted).toHaveBeenCalledWith("site-7");
    expect(messageSuccessMock).toHaveBeenCalledWith("Site updated.");
    expect(screen.getByTestId("save-result")).toHaveTextContent("Site updated");
    expect(screen.getByRole("button", { name: "Edit again" })).toBeInTheDocument();
  });

  it("handles edit load failure and empty detail responses", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("fail"));

    const { unmount } = render(<SiteSavePageClient initialId="site-bad" />);
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load that site.");
    });
    unmount();

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: null });
    render(<SiteSavePageClient initialId="site-null" />);
    await waitFor(() => {
      expect(screen.queryByTestId("site-loading-spinner")).not.toBeInTheDocument();
    });
  });

  it("submits the no-sales-tax flag when the checkbox is checked", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { id: "site-999" } });

    render(<SiteSavePageClient />);

    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "B&H Photo" },
    });
    fireEvent.click(screen.getByTestId("checkbox-no_sales_tax"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Create site" }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Create site" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/site",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const body = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body.no_sales_tax).toBe(true);
  });

  it("submits create and change requests in request mode for regular users", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "req-site-1" } });

    const { unmount } = render(<SiteSavePageClient submissionMode="request" />);

    expect(
      screen.getByText(/submission will be sent as a request for moderator review/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Micro Center" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Submit site request" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit site request" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const createReqBody = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(createReqBody.type).toBe("site");
    expect(createReqBody.entity_id).toBeNull();
    expect(createReqBody.title).toBe("Request to create: Micro Center");
    expect(createReqBody.description).toContain("Request kind: create site");
    expect(messageSuccessMock).toHaveBeenCalledWith("Site request submitted.");
    expect(screen.getByRole("button", { name: "Submit another request" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View site" })).not.toBeInTheDocument();

    unmount();

    // Change request
    fetchBackendWithAuthMock.mockReset();
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: { pkey: "site-8", name: "Newegg", domain: "https://newegg.com" },
      })
      .mockResolvedValueOnce({ data: { pkey: "req-site-2" } });

    render(
      <SiteSavePageClient
        initialId="site-8"
        submissionMode="request"
        submitActionLabel="Request Site Edit"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Newegg");
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Request Site Edit" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Request Site Edit" }));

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
    expect(changeReqBody.entity_id).toBe("site-8");
    expect(changeReqBody.title).toBe("Request to change: Newegg");
    expect(changeReqBody.description).toContain("Site id: site-8");
  });

  it("handles autoPublish flags and 4xx/5xx save errors", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 400,
          statusText: "Bad Request",
          path: "/site",
          payload: { message: "Site already exists" },
        }),
      )
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 500,
          statusText: "Server Error",
          path: "/site",
          payload: null,
        }),
      )
      .mockResolvedValueOnce({ data: { pkey: "site-pub" } });

    const { unmount } = render(<SiteSavePageClient autoPublishOnCreate />);

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Target" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create site" })).toBeInTheDocument();
    });

    // 400 error -> no console.error, shows backend message
    fireEvent.click(screen.getByRole("button", { name: "Create site" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Site already exists");
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    // 500 error -> logs console.error, shows fallback message
    fireEvent.click(screen.getByRole("button", { name: "Create site" }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't save that site.");
    });
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);

    // Succeeds with autoPublishOnCreate
    fireEvent.click(screen.getByRole("button", { name: "Create site" }));
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Site created.");
    });

    unmount();

    // autoPublishOnUpdate for non-moderator edit
    fetchBackendWithAuthMock.mockReset();
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({ data: { pkey: "site-upd", name: "Walmart" } })
      .mockResolvedValueOnce({ pkey: "site-upd" });

    render(<SiteSavePageClient initialId="site-upd" autoPublishOnUpdate />);
    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Walmart");
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Update site" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Update site" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/site",
        expect.objectContaining({ method: "PUT" }),
      );
    });
    const putCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/site" && (call[1] as RequestInit).method === "PUT",
    );
    expect(JSON.parse(String((putCall?.[1] as RequestInit).body)).published).toBe(true);
  });

  it("ignores duplicate submit clicks while a submission is in flight", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "site-dup" } });

    render(<SiteSavePageClient showIntro={false} />);

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Dup Site" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create site" })).toBeInTheDocument();
    });

    const submitButton = screen.getByRole("button", { name: "Create site" });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Site created.");
    });

    const siteCalls = fetchBackendWithAuthMock.mock.calls.filter(
      (call) => call[0] === "/site",
    );
    expect(siteCalls).toHaveLength(1);
  });

  it("stays on the form when required fields fail validation", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    render(<SiteSavePageClient showIntro={false} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    });

    expect(screen.getByTestId("input-name")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create site" })).not.toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
    expect(messageErrorMock).not.toHaveBeenCalled();
    expect(messageSuccessMock).not.toHaveBeenCalled();
  });
});
