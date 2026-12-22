import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadFile } from "antd";

import { EventCreatePanel } from "./event-create-panel";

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
  fetchBackendWithAuthMock,
  uploadManagedImagesMock,
  messageSuccessMock,
  messageErrorMock,
  selectFilterResults,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  uploadManagedImagesMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  selectFilterResults: [] as Array<{ input: string; matched: boolean }>,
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
        if (Object.is(values[name], value)) {
          return;
        }
        values = { ...values, [name]: value };
        notify();
      },
      setFieldsValue: (next) => {
        let changed = false;
        const merged = { ...values };
        for (const [key, val] of Object.entries(next)) {
          if (!Object.is(merged[key], val)) {
            merged[key] = val;
            changed = true;
          }
        }
        if (changed) {
          values = merged;
          notify();
        }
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

  function useWatch(name: string, form?: MockFormInstance) {
    const [, setVersion] = React.useState(0);
    React.useEffect(() => {
      if (!form) {
        return;
      }
      return form.__subscribe(() => setVersion((count) => count + 1));
    }, [form]);
    return form?.getFieldValue(name);
  }

  const FormComponent = ({
    form,
    disabled,
    children,
    className,
  }: {
    form?: MockFormInstance;
    disabled?: boolean;
    children?: React.ReactNode;
    className?: string;
  }) => (
    <FormContext.Provider value={{ form: form ?? null, disabled }}>
      <form className={className}>{children}</form>
    </FormContext.Provider>
  );

  const FormItem = ({
    name,
    label,
    extra,
    rules,
    valuePropName,
    noStyle,
    children,
  }: {
    name?: string;
    label?: React.ReactNode;
    extra?: React.ReactNode;
    rules?: FormRule[];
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

    React.useEffect(() => {
      if (!form || !name) {
        return;
      }
      return form.__registerRule(name, rules);
    }, [form, name, rules]);

    let control = children;
    if (name && form && React.isValidElement<Record<string, unknown>>(children)) {
      const value = form.getFieldValue(name);
      const isChecked = valuePropName === "checked";
      const childDisabled =
        typeof children.props.disabled === "boolean" ? children.props.disabled : disabled;

      control = React.cloneElement(children, {
        ...(isChecked ? { checked: Boolean(value) } : { value: value ?? "" }),
        disabled: childDisabled,
        "data-field": name,
        onChange: (eventOrValue: unknown) => {
          if (
            eventOrValue &&
            typeof eventOrValue === "object" &&
            "target" in eventOrValue &&
            eventOrValue.target &&
            typeof eventOrValue.target === "object"
          ) {
            const target = eventOrValue.target as { value?: unknown; checked?: boolean };
            form.setFieldValue(name, isChecked ? Boolean(target.checked) : target.value);
          } else {
            form.setFieldValue(name, eventOrValue);
          }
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
        {extra ? <div>{extra}</div> : null}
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
    disabled,
    type,
    placeholder,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    disabled?: boolean;
    type?: string;
    placeholder?: string;
    "data-field"?: string;
  }) => (
    <input
      id={dataField}
      data-testid={dataField ? `input-${dataField}` : undefined}
      type={type ?? "text"}
      value={value ?? ""}
      onChange={onChange}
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
    options = [],
    disabled,
    mode,
    showSearch,
    "data-field": dataField,
  }: {
    value?: string | string[];
    onChange?: (val: never) => void;
    options?: Array<{ label: string; value: string; searchText?: string }>;
    disabled?: boolean;
    mode?: string;
    showSearch?: {
      filterOption?: (input: string, option?: { label: string; value: string; searchText?: string }) => boolean;
    };
    "data-field"?: string;
  }) => {
    const filterOption = showSearch?.filterOption;
    if (mode === "multiple") {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div data-testid={dataField ? `select-${dataField}` : undefined}>
          {options.map((option) => (
            <label key={option.value}>
              <input
                type="checkbox"
                data-testid={`deal-option-${option.value}`}
                checked={selected.includes(option.value)}
                disabled={disabled}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...selected, option.value]
                    : selected.filter((entry) => entry !== option.value);
                  onChange?.(next as never);
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
      );
    }

    return (
      <div>
        <select
          id={dataField}
          data-testid={dataField ? `select-${dataField}` : undefined}
          value={typeof value === "string" ? value : ""}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.value as never)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {filterOption ? (
          <button
            type="button"
            data-testid={`filter-${dataField ?? "select"}`}
            onClick={() => {
              const la = options.find((opt) => opt.value === "America/Los_Angeles") ?? options[0];
              selectFilterResults.push({
                input: "los angeles",
                matched: filterOption("los angeles", la),
              });
              selectFilterResults.push({
                input: "nomatch",
                matched: filterOption("zzz-no-match", la),
              });
            }}
          >
            run-filter
          </button>
        ) : null}
      </div>
    );
  };

  const Switch = ({
    checked,
    onChange,
    disabled,
    "aria-label": ariaLabel,
    "data-field": dataField,
  }: {
    checked?: boolean;
    onChange?: (next: boolean) => void;
    disabled?: boolean;
    "aria-label"?: string;
    "data-field"?: string;
  }) => (
    <input
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      data-testid={dataField ? `switch-${dataField}` : undefined}
      checked={Boolean(checked)}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.checked)}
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
    Result: ({
      title,
      subTitle,
      extra,
    }: {
      title?: React.ReactNode;
      subTitle?: React.ReactNode;
      extra?: React.ReactNode[];
    }) => (
      <div data-testid="save-result">
        <div>{title}</div>
        <div>{subTitle}</div>
        <div>{extra}</div>
      </div>
    ),
    Select,
    Spin: () => <div data-testid="event-loading-spinner">Loading</div>,
    Steps: ({
      current,
      items,
    }: {
      current: number;
      items: Array<{ title: string }>;
    }) => (
      <ol data-testid="save-steps" data-current={String(current)}>
        {items.map((item) => (
          <li key={item.title}>{item.title}</li>
        ))}
      </ol>
    ),
    Switch,
    Tag: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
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
  PageIntro: ({
    eyebrow,
    title,
    description,
  }: {
    eyebrow: string;
    title: string;
    description: string;
  }) => (
    <div data-testid="page-intro">
      <span>{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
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
    <div data-testid="image-field">
      <span data-testid="image-count">{fileList.length}</span>
      <button
        type="button"
        data-testid="add-mock-image"
        onClick={() =>
          onChange([
            ...fileList,
            {
              uid: "img-1",
              name: "banner.jpg",
              status: "done",
              url: "https://cdn.example.com/banner.jpg",
            },
          ])
        }
      >
        Add image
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

describe("EventCreatePanel", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    uploadManagedImagesMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    selectFilterResults.length = 0;
    uploadManagedImagesMock.mockResolvedValue([]);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([
      "UTC",
      "America/Los_Angeles",
      "America/Denver",
      "America/Chicago",
      "America/New_York",
      "America/Anchorage",
      "Pacific/Honolulu",
      "Europe/London",
      "Asia/Kolkata",
      "Asia/Tokyo",
      "Australia/Sydney",
    ]);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it("disables the editor and renders a sign-in link when signed out", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(
      <EventCreatePanel
        showIntro
        embedded
        footerAction={<span data-testid="footer-slot">Footer</span>}
      />,
    );

    expect(screen.getByTestId("page-intro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByTestId("footer-slot")).toBeInTheDocument();
  });

  it("handles date/time syncing, timezone search, validation, and create submission", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/banner.jpg"]);
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "evt-new-1" } });
    const onSubmitted = vi.fn();

    render(<EventCreatePanel onSubmitted={onSubmitted} />);

    // Setting start_time auto-populates end_time (+1 day in all-day mode)
    const startInput = screen.getByTestId("input-start_time") as HTMLInputElement;
    const endInput = screen.getByTestId("input-end_time") as HTMLInputElement;
    expect(startInput.type).toBe("date");

    fireEvent.change(startInput, { target: { value: "2026-06-10" } });
    await waitFor(() => {
      expect(endInput.value).toBe("2026-06-11");
    });

    // Updating start_time again updates the auto-filled end_time
    fireEvent.change(startInput, { target: { value: "2026-06-12" } });
    await waitFor(() => {
      expect(endInput.value).toBe("2026-06-13");
    });

    // Clearing start_time and changing end_time auto-populates start_time (-1 day)
    fireEvent.change(startInput, { target: { value: "" } });
    fireEvent.change(endInput, { target: { value: "2026-06-20" } });
    await waitFor(() => {
      expect(startInput.value).toBe("2026-06-19");
    });

    // Toggle all-day off -> switches inputs to datetime-local and converts values
    const allDaySwitch = screen.getByRole("switch", { name: "All day" });
    fireEvent.click(allDaySwitch);
    await waitFor(() => {
      expect(startInput.type).toBe("datetime-local");
      expect(startInput.value).toBe("2026-06-19T00:00");
    });

    // Changing start_time in datetime-local mode auto-fills end_time (+1 day)
    fireEvent.change(endInput, { target: { value: "" } });
    fireEvent.change(startInput, { target: { value: "2026-06-15T09:30" } });
    await waitFor(() => {
      expect(endInput.value).toBe("2026-06-16T09:30");
    });

    // Toggle ignore timezone disables timezone selector
    const ignoreTzSwitch = screen.getByRole("switch", { name: "Ignore timezone" });
    const tzSelect = screen.getByTestId("select-tz") as HTMLSelectElement;
    fireEvent.click(ignoreTzSwitch);
    await waitFor(() => {
      expect(tzSelect).toBeDisabled();
    });
    fireEvent.click(ignoreTzSwitch);
    await waitFor(() => {
      expect(tzSelect).not.toBeDisabled();
    });

    // Exercise timezone Select filterOption
    fireEvent.click(screen.getByTestId("filter-tz"));
    expect(selectFilterResults).toEqual([
      { input: "los angeles", matched: true },
      { input: "nomatch", matched: false },
    ]);

    // Fill remaining fields and add image
    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "  Summer Sale  " },
    });
    fireEvent.change(screen.getByTestId("select-event_type"), {
      target: { value: "promotion" },
    });
    fireEvent.change(screen.getByTestId("select-tz"), {
      target: { value: "America/Los_Angeles" },
    });
    fireEvent.change(screen.getByTestId("textarea-description"), {
      target: { value: "  **Big savings**  " },
    });
    fireEvent.click(screen.getByTestId("add-mock-image"));
    expect(screen.getByTestId("image-count")).toHaveTextContent("1");
    expect(screen.queryByTestId("markdown-preview")).not.toBeInTheDocument();

    // Advance to Preview step, verify preview, go back & forward, then submit
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create event" })).toBeInTheDocument();
    });
    expect(screen.getByText("Summer Sale")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByTestId("input-name")).toHaveValue("  Summer Sale  ");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Create event" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/event",
        expect.objectContaining({
          method: "POST",
        }),
      );
    });

    const postCall = fetchBackendWithAuthMock.mock.calls.find((call) => call[0] === "/event");
    const parsedBody = JSON.parse(String((postCall?.[1] as RequestInit).body));
    expect(parsedBody).toEqual({
      name: "Summer Sale",
      description: "**Big savings**",
      event_type: "promotion",
      start_time: "2026-06-15T09:30",
      end_time: "2026-06-16T09:30",
      allday: false,
      ignore_timezone: false,
      tz: "America/Los_Angeles",
      images: ["https://cdn.example.com/banner.jpg"],
      published: true,
    });

    expect(onSubmitted).toHaveBeenCalledWith("evt-new-1");
    expect(messageSuccessMock).toHaveBeenCalledWith("Event created.");
    expect(screen.getByTestId("save-result")).toHaveTextContent("Event created");
    expect(screen.getByRole("link", { name: "View event" })).toHaveAttribute(
      "href",
      "/event-list/view/evt-new-1",
    );
    // Reset for another returns to Details step with cleared images
    fireEvent.click(screen.getByRole("button", { name: "Create another" }));
    expect(screen.getByTestId("save-steps")).toHaveAttribute("data-current", "1");
    expect(screen.getByTestId("image-count")).toHaveTextContent("0");
  });

  it("loads an existing event in edit mode and updates it with PUT", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "evt-42",
          name: "Black Friday",
          summary: "Doorbusters all week",
          type: "holiday",
          allday: false,
          ignore_timezone: false,
          tz: "America/New_York",
          start_time: "May 10, 2026 14:30:00 UTC",
          end_time: "not-a-valid-date",
          media: ["https://cdn.example.com/bf.png", "", 123],
        },
      })
      .mockResolvedValueOnce({ pkey: "evt-42" });

    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/bf.png"]);
    const onSubmitted = vi.fn();

    render(<EventCreatePanel initialId="evt-42" onSubmitted={onSubmitted} />);

    expect(screen.getByTestId("event-loading-spinner")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Black Friday");
    });

    expect(screen.getByTestId("textarea-description")).toHaveValue("Doorbusters all week");
    expect(screen.getByTestId("select-event_type")).toHaveValue("holiday");
    expect(screen.getByTestId("image-count")).toHaveTextContent("1");

    fireEvent.change(screen.getByTestId("input-name"), {
      target: { value: "Black Friday Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Update event" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Update event" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/event",
        expect.objectContaining({
          method: "PUT",
        }),
      );
    });

    const putCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/event" && (call[1] as RequestInit).method === "PUT",
    );
    const body = JSON.parse(String((putCall?.[1] as RequestInit).body));
    expect(body.pkey).toBe("evt-42");
    expect(body.published).toBe(true);
    expect(onSubmitted).toHaveBeenCalledWith("evt-42");
    expect(messageSuccessMock).toHaveBeenCalledWith("Event updated.");
    // Edit mode keeps current values rather than resetting when clicking Edit again
    fireEvent.click(screen.getByRole("button", { name: "Edit again" }));
    expect(screen.getByTestId("input-name")).toHaveValue("Black Friday Updated");
  });

  it("handles edit mode with ignore_timezone=true and allday=true date conversions", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        pkey: "evt-tz",
        name: "Global Drop",
        description: "Local midnight",
        event_type: "launch",
        allday: true,
        ignore_timezone: true,
        tz: "Invalid/ZoneName",
        start_time: "May 10, 2026 14:30:00 UTC",
        end_time: "invalid-end-date-value",
      },
    });

    render(<EventCreatePanel initialId="evt-tz" />);

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Global Drop");
    });

    expect((screen.getByTestId("input-start_time") as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((screen.getByTestId("input-end_time") as HTMLInputElement).getAttribute("value")).toBe(
      "invalid-en",
    );

    // Switch allday off while ignore_timezone is true to hit ignoreTimezone datetime-local branch
    fireEvent.click(screen.getByRole("switch", { name: "All day" }));
    await waitFor(() => {
      expect((screen.getByTestId("input-start_time") as HTMLInputElement).type).toBe("datetime-local");
    });
  });

  it("handles edit load failure and empty detail responses", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("Network error"));

    const { unmount } = render(<EventCreatePanel initialId="evt-fail" />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("We couldn't load that event.");
    });
    unmount();

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: null });
    render(<EventCreatePanel initialId="evt-null" />);
    await waitFor(() => {
      expect(screen.queryByTestId("event-loading-spinner")).not.toBeInTheDocument();
    });
  });

  it("submits create and change requests for non-moderators in request mode", async () => {
    useAuthMock.mockReturnValue({ profile: regularProfile, loading: false });
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "req-1" } });

    const { unmount } = render(
      <EventCreatePanel
        submissionMode="request"
        embedded
        submitActionLabel="Send Event Proposal"
      />,
    );

    expect(
      screen.getByText(/submission will be sent as a request for moderator review/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Spring Promo" } });
    fireEvent.change(screen.getByTestId("input-start_time"), { target: { value: "2026-04-01" } });
    fireEvent.change(screen.getByTestId("input-end_time"), { target: { value: "" } });
    fireEvent.change(screen.getByTestId("textarea-description"), {
      target: { value: "Details here" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send Event Proposal" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Event Proposal" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/request/create",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const createReqBody = JSON.parse(
      String((fetchBackendWithAuthMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(createReqBody.type).toBe("event");
    expect(createReqBody.entity_id).toBeNull();
    expect(createReqBody.title).toBe("Request to create: Spring Promo");
    expect(createReqBody.description).toContain("Request kind: create event");
    expect(createReqBody.description).toContain("Images: (none)");
    expect(messageSuccessMock).toHaveBeenCalledWith("Event request submitted.");
    expect(screen.queryByRole("link", { name: "View event" })).not.toBeInTheDocument();

    unmount();

    // Now test change request in request mode (non-embedded)
    fetchBackendWithAuthMock.mockReset();
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "evt-99",
          name: "Existing Event",
          description: "Old details",
          event_type: "sale",
          allday: true,
          ignore_timezone: false,
          tz: "America/Los_Angeles",
          start_time: "2026-07-01",
          end_time: "2026-07-03",
        },
      })
      .mockResolvedValueOnce({ data: { pkey: "req-2" } });
    uploadManagedImagesMock.mockResolvedValue(["https://cdn.example.com/flyer.png"]);

    render(<EventCreatePanel initialId="evt-99" submissionMode="request" />);

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Existing Event");
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Submit event request" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit event request" }));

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
    expect(changeReqBody.entity_id).toBe("evt-99");
    expect(changeReqBody.title).toBe("Request to change: Existing Event");
    expect(changeReqBody.description).toContain("Event id: evt-99");
    expect(changeReqBody.description).toContain("Images: https://cdn.example.com/flyer.png");
  });

  it("syncs selected related deals through the links endpoint on update", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "evt-77",
          name: "Walmart Black Friday",
          description: "Doorbusters",
          event_type: "sale",
          allday: true,
          ignore_timezone: false,
          tz: "America/New_York",
          start_time: "2026-11-20",
          end_time: "2026-11-30",
          media: [],
          News: [{ pkey: "news-1", title: "TV Deal" }],
        },
      })
      .mockResolvedValueOnce({ data: [{ pkey: "news-2", title: "Laptop Deal" }] })
      .mockResolvedValueOnce({});

    render(<EventCreatePanel initialId="evt-77" />);

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Walmart Black Friday");
    });

    // Linked deals are pre-checked and recent deals are offered as extra options
    await waitFor(() => {
      expect(screen.getByTestId("deal-option-news-1")).toBeChecked();
    });
    expect(screen.getByTestId("deal-option-news-2")).not.toBeChecked();
    fireEvent.click(screen.getByTestId("deal-option-news-2"));

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Update event" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Update event" }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/event/evt-77/links",
        expect.objectContaining({ method: "PUT" }),
      );
    });

    const linksCall = fetchBackendWithAuthMock.mock.calls.find(
      (call) => call[0] === "/event/evt-77/links",
    );
    expect(JSON.parse(String((linksCall?.[1] as RequestInit).body))).toEqual({
      news_pkeys: ["news-1", "news-2"],
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Event updated.");
  });

  it("keeps the event save successful when deal linking fails", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          pkey: "evt-78",
          name: "Target Deal Days",
          description: "Big savings",
          event_type: "sale",
          allday: true,
          ignore_timezone: false,
          tz: "UTC",
          start_time: "2026-10-08",
          end_time: "2026-10-10",
          media: [],
          News: [],
        },
      })
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ pkey: "evt-78" })
      .mockRejectedValueOnce(new Error("Links boom"));

    render(<EventCreatePanel initialId="evt-78" />);

    await waitFor(() => {
      expect(screen.getByTestId("input-name")).toHaveValue("Target Deal Days");
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Update event" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Update event" }));

    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith("Event updated.");
    });
    expect(messageErrorMock).toHaveBeenCalledWith(
      "We couldn't link the selected deals to this event.",
    );
  });

  it("shows an error toast when saving fails and handles fallback timezone lists", async () => {
    useAuthMock.mockReturnValue({ profile: moderatorProfile, loading: false });
    uploadManagedImagesMock.mockRejectedValueOnce(new Error("Upload boom"));

    const originalSupportedValuesOf = Intl.supportedValuesOf;
    Object.defineProperty(Intl, "supportedValuesOf", {
      configurable: true,
      value: () => {
        throw new Error("Unsupported");
      },
    });

    try {
      render(<EventCreatePanel />);

      // Flush requestAnimationFrame for browser timezone detection
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });

      fireEvent.change(screen.getByTestId("input-name"), { target: { value: "Broken Event" } });
      fireEvent.change(screen.getByTestId("input-start_time"), { target: { value: "2026-08-01" } });
      fireEvent.change(screen.getByTestId("textarea-description"), { target: { value: "Desc" } });

      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Create event" })).toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole("button", { name: "Create event" }));

      await waitFor(() => {
        expect(messageErrorMock).toHaveBeenCalledWith("We couldn't save that event.");
      });
    } finally {
      Object.defineProperty(Intl, "supportedValuesOf", {
        configurable: true,
        value: originalSupportedValuesOf,
      });
    }
  });
});
