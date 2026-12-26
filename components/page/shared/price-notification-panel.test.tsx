import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import { BackendHttpError } from "@/lib/auth-backend-client";
import { PriceNotificationPanel } from "./price-notification-panel";

type FieldErrorEntry = {
  name: string;
  errors: string[];
};

type MockFormInstance<T extends Record<string, unknown> = Record<string, unknown>> = {
  getFieldValue: (name: string) => unknown;
  getFieldsValue: () => T;
  setFieldValue: (name: string, value: unknown) => void;
  setFieldsValue: (values: Partial<T>) => void;
  setFields: (fields: FieldErrorEntry[]) => void;
  validateFields: () => Promise<T>;
  __subscribe: (listener: () => void) => () => void;
  __getFieldErrors: (name: string) => string[];
  __setOnValuesChange: (cb?: (changed: Record<string, unknown>, all: T) => void) => void;
  __userChange: (name: string, value: unknown) => void;
  __initDefaults: (defaults?: Partial<T>) => void;
};

const {
  useAuthMock,
  refreshProfileMock,
  fetchBackendWithAuthMock,
  messageSuccessMock,
  messageErrorMock,
  failNextValidationRef,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  refreshProfileMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  messageErrorMock: vi.fn(),
  failNextValidationRef: { current: false },
}));

vi.mock("antd", () => {
  const FormContext = React.createContext<MockFormInstance | null>(null);
  const RadioGroupContext = React.createContext<{
    name?: string;
    value?: string;
    disabled?: boolean;
    onChange?: (val: string) => void;
  }>({});

  function createMockForm<T extends Record<string, unknown>>(): MockFormInstance<T> {
    let values: Record<string, unknown> = {};
    let initialized = false;
    const errorsMap = new Map<string, string[]>();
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
      setFields: (fields) => {
        for (const entry of fields) {
          errorsMap.set(entry.name, entry.errors);
        }
        notify();
      },
      validateFields: async () => {
        if (failNextValidationRef.current) {
          failNextValidationRef.current = false;
          throw { errorFields: [{ name: ["type"], errors: ["Invalid"] }] };
        }
        return { ...values } as T;
      },
      __subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      __getFieldErrors: (name) => errorsMap.get(name) ?? [],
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
    initialValues,
    onValuesChange,
    children,
  }: {
    form?: MockFormInstance;
    initialValues?: Record<string, unknown>;
    onValuesChange?: (changed: Record<string, unknown>, all: Record<string, unknown>) => void;
    children?: React.ReactNode;
  }) => {
    if (form) {
      form.__initDefaults(initialValues);
      form.__setOnValuesChange(onValuesChange);
    }
    return (
      <FormContext.Provider value={form ?? null}>
        <form>{children}</form>
      </FormContext.Provider>
    );
  };

  const FormItem = ({
    name,
    valuePropName,
    noStyle,
    children,
  }: {
    name?: string;
    valuePropName?: string;
    noStyle?: boolean;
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

    const fieldErrors = name && form ? form.__getFieldErrors(name) : [];

    let control = children;
    if (name && form && React.isValidElement<Record<string, unknown>>(children)) {
      const value = form.getFieldValue(name);
      const isChecked = valuePropName === "checked";

      control = React.cloneElement(children, {
        ...(isChecked ? { checked: Boolean(value) } : { value }),
        "data-field": name,
        onChange: (eventOrValue: unknown) => {
          // Real antd chains the child's own onChange before its internal
          // handler; mirror that so component-level handlers (e.g. the
          // criteria Radio.Group defaulting `comparison`) still run.
          const childOnChange = (
            children.props as { onChange?: (value: unknown) => void }
          ).onChange;
          if (typeof childOnChange === "function") {
            childOnChange(eventOrValue);
          }
          if (
            eventOrValue &&
            typeof eventOrValue === "object" &&
            "target" in eventOrValue &&
            eventOrValue.target &&
            typeof eventOrValue.target === "object"
          ) {
            const target = eventOrValue.target as { value?: unknown; checked?: boolean };
            form.__userChange(name, isChecked ? Boolean(target.checked) : target.value);
          } else {
            form.__userChange(name, eventOrValue);
          }
        },
      });
    }

    if (noStyle) {
      return (
        <>
          {control}
          {fieldErrors.map((err) => (
            <span key={err} role="alert" data-testid={`error-${name}`}>
              {err}
            </span>
          ))}
        </>
      );
    }

    return (
      <div>
        {control}
        {fieldErrors.map((err) => (
          <span key={err} role="alert" data-testid={`error-${name}`}>
            {err}
          </span>
        ))}
      </div>
    );
  };

  const Form = Object.assign(FormComponent, {
    Item: FormItem,
    useForm,
    useWatch,
  });

  const Checkbox = ({
    checked,
    onChange,
    children,
    "data-field": dataField,
  }: {
    checked?: boolean;
    onChange?: (event: { target: { checked: boolean } }) => void;
    children?: React.ReactNode;
    "data-field"?: string;
  }) => (
    <label>
      <input
        type="checkbox"
        data-testid={dataField ? `checkbox-${dataField}` : undefined}
        checked={Boolean(checked)}
        onChange={(event) => onChange?.({ target: { checked: event.target.checked } })}
      />
      {children}
    </label>
  );

  const RadioGroup = ({
    value,
    disabled,
    onChange,
    children,
    "data-field": dataField,
  }: {
    value?: string;
    disabled?: boolean;
    onChange?: (val: string) => void;
    children?: React.ReactNode;
    "data-field"?: string;
  }) => (
    <RadioGroupContext.Provider value={{ name: dataField, value, disabled, onChange }}>
      <div role="radiogroup" data-testid={dataField ? `radiogroup-${dataField}` : undefined}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );

  const RadioBase = ({
    value,
    disabled,
    children,
  }: {
    value: string;
    disabled?: boolean;
    children?: React.ReactNode;
  }) => {
    const group = React.useContext(RadioGroupContext);
    const isDisabled = Boolean(disabled || group.disabled);

    return (
      <label>
        <input
          type="radio"
          name={group.name}
          value={value}
          data-testid={`radio-${group.name ?? "group"}-${value}`}
          checked={group.value === value}
          disabled={isDisabled}
          onChange={() => group.onChange?.(value)}
        />
        {children}
      </label>
    );
  };

  const Radio = Object.assign(RadioBase, { Group: RadioGroup });

  const InputNumber = ({
    value,
    onChange,
    disabled,
    "aria-label": ariaLabel,
    "data-field": dataField,
  }: {
    value?: number | null;
    onChange?: (val: number | null) => void;
    disabled?: boolean;
    "aria-label"?: string;
    "data-field"?: string;
  }) => (
    <input
      type="text"
      aria-label={ariaLabel}
      data-testid={dataField ? `number-${dataField}` : undefined}
      value={value == null ? "" : String(value)}
      disabled={disabled}
      onChange={(event) => {
        const raw = event.target.value.trim();
        if (!raw) {
          onChange?.(null);
          return;
        }
        const parsed = Number(raw);
        onChange?.(Number.isFinite(parsed) ? parsed : null);
      }}
    />
  );

  const Select = ({
    value,
    onChange,
    disabled,
    options = [],
    "aria-label": ariaLabel,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: (val: string) => void;
    disabled?: boolean;
    options?: Array<{ label: string; value: string }>;
    "aria-label"?: string;
    "data-field"?: string;
  }) => (
    <select
      aria-label={ariaLabel}
      data-testid={dataField ? `select-${dataField}` : undefined}
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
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
      useApp: () => ({ message: antdMessage }),
    },
    Button,
    Checkbox,
    Divider: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    Form,
    InputNumber,
    Radio,
    Select,
    Skeleton: () => <div data-testid="notification-skeleton">Loading</div>,
  };
});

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

const messages = getCommonMessages("en").settings.watchList;

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe("PriceNotificationPanel", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    refreshProfileMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    messageSuccessMock.mockReset();
    messageErrorMock.mockReset();
    failNextValidationRef.current = false;
    refreshProfileMock.mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({
      profile: { pkey: "user-1", email: "buyer@example.com" },
      refreshProfile: refreshProfileMock,
    });
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("loads null notification with disabled controls and renders without email when signed out", async () => {
    useAuthMock.mockReturnValue({
      profile: null,
      refreshProfile: refreshProfileMock,
    });
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: null });

    render(<PriceNotificationPanel itemId="item-1" messages={messages} />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/pricing-notification/get",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ item: "item-1" }),
        }),
      );
    });

    await flushMicrotasks();

    expect(screen.getByText(messages.notificationIntro)).toBeInTheDocument();
    expect(screen.getByTestId("checkbox-enabled")).not.toBeChecked();
    expect(screen.getByTestId("radio-type-any")).toBeDisabled();
    expect(screen.queryByRole("button", { name: messages.save })).not.toBeInTheDocument();
    expect(screen.queryByText(/buyer@example\.com/)).not.toBeInTheDocument();
  });

  it("hydrates existing percent_lowest notification, allows cancel reset, and saves updates", async () => {
    const onSaved = vi.fn();
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          enabled: "1",
          criteria_type: "percent_lowest",
          criteria_value: 12,
          frequency: "week",
          method: ["email"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          enabled: true,
          criteria_type: "any",
          criteria_value: 0,
          frequency: "day",
          method: ["email"],
        },
      });

    render(<PriceNotificationPanel itemId="item-2" messages={messages} onSaved={onSaved} />);

    await waitFor(() => {
      expect(screen.getByTestId("checkbox-enabled")).toBeChecked();
    });
    await flushMicrotasks();

    expect(screen.getByText(/buyer@example\.com/)).toBeInTheDocument();
    expect(screen.getByTestId("radio-type-percent")).toBeChecked();
    expect(screen.getByTestId("number-percentValue")).toHaveValue("12");
    expect(screen.getByTestId("select-comparePercent")).toHaveValue("lowest");
    expect(screen.getByTestId("radio-frequency-week")).toBeChecked();

    // Edit form -> becomes dirty -> cancel restores loaded values
    fireEvent.click(screen.getByTestId("radio-type-any"));
    expect(screen.getByRole("button", { name: messages.save })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: messages.cancel }));
    await flushMicrotasks();
    expect(screen.getByTestId("radio-type-percent")).toBeChecked();
    expect(screen.queryByRole("button", { name: messages.save })).not.toBeInTheDocument();

    // Switch to "any" and frequency "day" and save
    fireEvent.click(screen.getByTestId("radio-type-any"));
    fireEvent.click(screen.getByTestId("radio-frequency-day"));
    fireEvent.click(screen.getByRole("button", { name: messages.save }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/pricing-notification/set",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            item: "item-2",
            enabled: true,
            type: "any",
            frequency: "day",
            method: "email",
            value: 0,
          }),
        }),
      );
    });

    expect(messageSuccessMock).toHaveBeenCalledWith(messages.alertSaved);
    expect(refreshProfileMock).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ criteria_type: "any", frequency: "day" }),
    );
  });

  it("validates and saves percent, dollar, and exact cost criteria types", async () => {
    fetchBackendWithAuthMock
      .mockResolvedValueOnce({
        data: {
          enabled: 1,
          criteria_type: "dollar_last",
          criteria_value: 20,
          frequency: "invalid",
          method: ["text"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          enabled: true,
          criteria_type: "percent_lowest",
          criteria_value: 15,
          frequency: "now",
          method: ["email"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          enabled: true,
          criteria_type: "dollar_lowest",
          criteria_value: 30,
          frequency: "now",
          method: ["email"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          enabled: true,
          criteria_type: "cost",
          criteria_value: 199,
          frequency: "now",
          method: ["email"],
        },
      });

    render(<PriceNotificationPanel itemId="item-3" messages={messages} />);

    await waitFor(() => {
      expect(screen.getByTestId("radio-type-dollar")).toBeChecked();
    });
    await flushMicrotasks();

    expect(screen.getByTestId("number-dollarValue")).toHaveValue("20");
    expect(screen.getByTestId("radio-frequency-now")).toBeChecked();
    expect(screen.getByTestId("radio-method-text")).toBeChecked();

    // Percent invalid (empty) -> error, no POST
    fireEvent.click(screen.getByTestId("radio-type-percent"));
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(screen.getByTestId("error-percentValue")).toHaveTextContent(messages.invalidNumber);
    });
    expect(fetchBackendWithAuthMock).toHaveBeenCalledTimes(1);

    // Percent valid
    fireEvent.change(screen.getByTestId("number-percentValue"), { target: { value: "15" } });
    fireEvent.change(screen.getByTestId("select-comparePercent"), { target: { value: "lowest" } });
    fireEvent.click(screen.getByRole("button", { name: messages.save }));

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/pricing-notification/set",
        expect.objectContaining({
          body: JSON.stringify({
            item: "item-3",
            enabled: true,
            type: "percent_lowest",
            frequency: "now",
            method: "text",
            value: 15,
            comparison: "gt",
          }),
        }),
      );
    });
    await flushMicrotasks();

    // Dollar invalid (0) -> error
    fireEvent.click(screen.getByTestId("radio-type-dollar"));
    fireEvent.change(screen.getByTestId("number-dollarValue"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(screen.getByTestId("error-dollarValue")).toHaveTextContent(messages.invalidNumber);
    });

    // Dollar valid
    fireEvent.change(screen.getByTestId("number-dollarValue"), { target: { value: "30" } });
    fireEvent.change(screen.getByTestId("select-compareDollar"), { target: { value: "lowest" } });
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/pricing-notification/set",
        expect.objectContaining({
          body: JSON.stringify({
            item: "item-3",
            enabled: true,
            type: "dollar_lowest",
            frequency: "now",
            method: "email",
            value: 30,
            comparison: "gt",
          }),
        }),
      );
    });
    await flushMicrotasks();

    // Cost invalid (empty) -> error
    fireEvent.click(screen.getByTestId("radio-type-cost"));
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(screen.getByTestId("error-costValue")).toHaveTextContent(messages.invalidNumber);
    });

    // Cost valid (user selecting cost defaults comparison to "lt" / less than)
    fireEvent.change(screen.getByTestId("number-costValue"), { target: { value: "199" } });
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/pricing-notification/set",
        expect.objectContaining({
          body: JSON.stringify({
            item: "item-3",
            enabled: true,
            type: "cost",
            frequency: "now",
            method: "email",
            value: 199,
            comparison: "lt",
          }),
        }),
      );
    });
  });

  it("shows the comparison selector for threshold criteria and hides it for any", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        enabled: true,
        criteria_type: "cost",
        criteria_value: 45,
        comparison: null, // legacy row: no explicit operator
        frequency: "now",
        method: ["email"],
      },
    });

    render(<PriceNotificationPanel itemId="item-cmp" messages={messages} />);

    await waitFor(() => {
      expect(screen.getByTestId("select-comparison")).toBeInTheDocument();
    });

    const comparisonSelect = screen.getByTestId("select-comparison") as HTMLSelectElement;
    // Operator options start with less-than ("lt") first
    expect(Array.from(comparisonSelect.options).map((o) => o.value)).toEqual([
      "lt",
      "lte",
      "eq",
      "gte",
      "gt",
    ]);
    // legacy cost rows preserve below-or-equal
    expect(comparisonSelect.value).toBe("lte");

    // switching to "any" hides the selector — comparison is meaningless there
    fireEvent.click(screen.getByTestId("radio-type-any"));
    await waitFor(() => {
      expect(screen.queryByTestId("select-comparison")).not.toBeInTheDocument();
    });
  });

  it("hydrates an explicit comparison operator from the record", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: {
        enabled: true,
        criteria_type: "cost",
        criteria_value: 45,
        comparison: "eq",
        frequency: "now",
        method: ["email"],
      },
    });

    render(<PriceNotificationPanel itemId="item-eq" messages={messages} />);

    await waitFor(() => {
      expect(screen.getByTestId("select-comparison")).toBeInTheDocument();
    });
    expect(
      (screen.getByTestId("select-comparison") as HTMLSelectElement).value,
    ).toBe("eq");
  });

  it("handles load errors, save errors, form validation errorFields, and disabling alerts", async () => {
    fetchBackendWithAuthMock
      .mockRejectedValueOnce(new Error("Load failed"))
      .mockRejectedValueOnce(
        new BackendHttpError({
          status: 500,
          statusText: "Server Error",
          path: "/user/pricing-notification/set",
          payload: { message: "Notification service down" },
        }),
      )
      .mockResolvedValueOnce({
        data: {
          enabled: false,
          criteria_type: "cost",
          criteria_value: 45,
          frequency: "now",
          method: null,
        },
      });
    refreshProfileMock.mockRejectedValueOnce(new Error("refresh fail"));

    render(<PriceNotificationPanel itemId="item-err" messages={messages} />);

    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Load failed");
    });
    await flushMicrotasks();

    // Toggle enabled on -> dirty
    fireEvent.click(screen.getByTestId("checkbox-enabled"));

    // Simulate AntD validateFields throwing errorFields -> ignored silently
    failNextValidationRef.current = true;
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await flushMicrotasks();
    expect(messageErrorMock).toHaveBeenCalledTimes(1);

    // Real save failure -> error toast
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(messageErrorMock).toHaveBeenCalledWith("Notification service down");
    });

    // Toggle enabled off and save successfully even when refreshProfile rejects
    fireEvent.click(screen.getByTestId("checkbox-enabled"));
    expect(screen.getByTestId("radio-frequency-now")).toBeDisabled();
    expect(screen.getByTestId("radio-method-email")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: messages.save }));
    await waitFor(() => {
      expect(messageSuccessMock).toHaveBeenCalledWith(messages.alertSaved);
    });

    // Uses container queries and semantic tokens so narrow drawers stack cleanly in dark mode
    const formEl = screen.getByTestId("checkbox-enabled").closest("form");
    expect(formEl?.parentElement).toHaveClass("@container");
    expect(formEl?.innerHTML).not.toContain("xl:flex-row");
    expect(formEl?.innerHTML).not.toContain("bg-[#fbfefe]");
  });
});
