import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Functional antd mock: a singleton store backs Form.useForm/useWatch/Item so
// the panel's real logic (hydrate → dirty → save/cancel) is exercised without
// antd's async message roots (repo convention; see price-notification-panel).
const antdMocks = vi.hoisted(() => {
  const store: Record<string, unknown> = {};
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };
  return {
    store,
    listeners,
    notify,
    setFieldsMock: vi.fn(),
    formApi: {
      setFieldsValue: (patch: Record<string, unknown>) => {
        Object.assign(store, patch);
        notify();
      },
      setFields: (...args: unknown[]) => antdMocks.setFieldsMock(...args),
      getFieldsValue: () => ({ ...store }),
      validateFields: async () => ({ ...store }),
    },
    message: { success: vi.fn(), error: vi.fn() },
  };
});

vi.mock("antd", async () => {
  const React = await import("react");
  const { store, listeners, notify, formApi, message } = antdMocks;

  const RadioGroupContext = React.createContext<{
    value?: unknown;
    disabled?: boolean;
    onChange?: (event: { target: { value: unknown } }) => void;
  } | null>(null);

  const RadioGroup = ({
    value,
    disabled,
    onChange,
    children,
  }: {
    value?: unknown;
    disabled?: boolean;
    onChange?: (event: { target: { value: unknown } }) => void;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      RadioGroupContext.Provider,
      { value: { value, disabled, onChange } },
      React.createElement("div", null, children),
    );

  const Radio = ({
    value,
    disabled,
    children,
  }: {
    value?: unknown;
    disabled?: boolean;
    children?: React.ReactNode;
  }) => {
    const group = React.useContext(RadioGroupContext);
    return React.createElement(
      "label",
      null,
      React.createElement("input", {
        type: "radio",
        checked: group?.value === value,
        disabled: Boolean(disabled || group?.disabled),
        "data-testid": `radio-${String(value)}`,
        onChange: () => group?.onChange?.({ target: { value } }),
      }),
      children,
    );
  };
  (Radio as unknown as { Group: unknown }).Group = RadioGroup;

  const Checkbox = ({
    checked,
    onChange,
    children,
  }: {
    checked?: boolean;
    onChange?: (event: { target: { checked: boolean } }) => void;
    children?: React.ReactNode;
  }) =>
    React.createElement(
      "label",
      null,
      React.createElement("input", {
        type: "checkbox",
        checked: Boolean(checked),
        "data-testid": "checkbox-enabled",
        onChange: (event: { target: { checked: boolean } }) =>
          onChange?.({ target: { checked: event.target.checked } }),
      }),
      children,
    );

  const InputNumber = ({
    value,
    disabled,
    onChange,
    "aria-label": ariaLabel,
  }: {
    value?: number | null;
    disabled?: boolean;
    onChange?: (value: number | null) => void;
    "aria-label"?: string;
  }) =>
    React.createElement("input", {
      type: "number",
      "aria-label": ariaLabel,
      value: value ?? "",
      disabled: Boolean(disabled),
      onChange: (event: { target: { value: string } }) =>
        onChange?.(event.target.value === "" ? null : Number(event.target.value)),
    });

  const Select = ({
    value,
    disabled,
    options,
    onChange,
    "aria-label": ariaLabel,
  }: {
    value?: string;
    disabled?: boolean;
    options?: Array<{ value: string; label: string }>;
    onChange?: (value: string) => void;
    "aria-label"?: string;
  }) =>
    React.createElement(
      "select",
      {
        "aria-label": ariaLabel,
        value: value ?? "",
        disabled: Boolean(disabled),
        onChange: (event: { target: { value: string } }) =>
          onChange?.(event.target.value),
      },
      (options ?? []).map((opt) =>
        React.createElement(
          "option",
          { key: opt.value, value: opt.value },
          opt.label,
        ),
      ),
    );

  const FormContext = React.createContext<{
    userChange: (name: string, value: unknown) => void;
  } | null>(null);

  const FormItem = ({
    name,
    valuePropName,
    children,
  }: {
    name: string;
    valuePropName?: string;
    children?: React.ReactNode;
  }) => {
    const ctx = React.useContext(FormContext);
    const value = store[name];
    const control = React.isValidElement(children)
      ? React.cloneElement(
          children as React.ReactElement<Record<string, unknown>>,
          {
            [valuePropName ?? "value"]: value,
            onChange: (eventOrValue: unknown) => {
              const childOnChange = (
                children.props as { onChange?: (arg: unknown) => void }
              ).onChange;
              childOnChange?.(eventOrValue);
              if (
                eventOrValue &&
                typeof eventOrValue === "object" &&
                "target" in eventOrValue
              ) {
                const target = (
                  eventOrValue as {
                    target: { value?: unknown; checked?: boolean };
                  }
                ).target;
                ctx?.userChange(
                  name,
                  valuePropName === "checked"
                    ? Boolean(target.checked)
                    : target.value,
                );
              } else {
                ctx?.userChange(name, eventOrValue);
              }
            },
          },
        )
      : children;
    return React.createElement("div", null, control);
  };

  const FormComponent = ({
    onValuesChange,
    children,
  }: {
    onValuesChange?: (
      changed: Record<string, unknown>,
      all: Record<string, unknown>,
    ) => void;
    children?: React.ReactNode;
  }) => {
    const [, forceRender] = React.useReducer((x: number) => x + 1, 0);
    React.useEffect(() => {
      listeners.add(forceRender);
      return () => {
        listeners.delete(forceRender);
      };
    }, []);
    const ctx = React.useMemo(
      () => ({
        userChange: (name: string, value: unknown) => {
          store[name] = value;
          onValuesChange?.({ [name]: value }, { ...store });
          notify();
        },
      }),
      [onValuesChange],
    );
    return React.createElement(
      FormContext.Provider,
      { value: ctx },
      children,
    );
  };
  const Form = Object.assign(FormComponent, {
    Item: FormItem,
    useForm: () => [formApi],
    useWatch: (name: string) => {
      const [, forceRender] = React.useReducer((x: number) => x + 1, 0);
      React.useEffect(() => {
        listeners.add(forceRender);
        return () => {
          listeners.delete(forceRender);
        };
      }, []);
      return store[name];
    },
  });

  return {
    __esModule: true,
    App: { useApp: () => ({ message }) },
    Button: ({
      children,
      onClick,
      disabled,
      loading,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
      loading?: boolean;
    }) =>
      React.createElement(
        "button",
        { onClick, disabled: Boolean(disabled) || Boolean(loading) },
        children,
      ),
    Checkbox,
    Form,
    InputNumber,
    Radio,
    Select,
    Skeleton: () => React.createElement("div", { "data-testid": "skeleton" }),
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    profile: { uid: "firebase-uid", email: "user@example.com" },
    refreshProfile: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocaleOrDefault: () => "en",
}));

const fetchBackendWithAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
  unwrapBackendData: (response: { data?: unknown } | null) =>
    response?.data ?? null,
}));

import { SiteNotificationPanel } from "./site-notification-panel";
import { getCommonMessages } from "@/i18n/get-common-messages";

const SITE_ID = "33333333-3333-3333-3333-333333333333";
const messages = getCommonMessages("en").siteWatch;

const RECORD = {
  pkey: "66666666-6666-6666-6666-666666666666",
  site_id: SITE_ID,
  enabled: true,
  criteria_type: "any",
  criteria_value: null,
  comparison: null,
  frequency: "day",
  method: ["email"],
};

describe("SiteNotificationPanel", () => {
  beforeEach(() => {
    for (const key of Object.keys(antdMocks.store)) {
      delete antdMocks.store[key];
    }
    antdMocks.setFieldsMock.mockClear();
    antdMocks.message.success.mockClear();
    antdMocks.message.error.mockClear();
    fetchBackendWithAuthMock.mockReset();
  });

  it("loads site settings, hides dollar/text options, and hydrates the form", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: RECORD });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/site-notification/get",
        expect.objectContaining({ method: "POST" }),
      );
    });
    const [, init] = fetchBackendWithAuthMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(JSON.parse(String(init.body))).toEqual({ site: SITE_ID });

    await waitFor(() => {
      expect(
        (screen.getByTestId("checkbox-enabled") as HTMLInputElement).checked,
      ).toBe(true);
    });
    expect(
      (screen.getByTestId("radio-any") as HTMLInputElement).checked,
    ).toBe(true);
    expect(
      (screen.getByTestId("radio-day") as HTMLInputElement).checked,
    ).toBe(true);
    expect(screen.queryByTestId("radio-dollar")).toBeNull();
    expect(screen.queryByTestId("radio-text")).toBeNull();
    expect(screen.queryByRole("button", { name: messages.save })).toBeNull();
  });

  it("saves percentage threshold criteria (percent_lowest / percent_last) without dollar option", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: null });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByTestId("checkbox-enabled"));
    fireEvent.click(screen.getByTestId("radio-percent"));
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "15" },
    });
    fireEvent.click(screen.getByTestId("radio-week"));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: messages.save }),
      ).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: messages.save }));

    await waitFor(() => {
      expect(
        fetchBackendWithAuthMock.mock.calls.some(
          ([url]) => url === "/user/site-notification/set",
        ),
      ).toBe(true);
    });
    const setCall = fetchBackendWithAuthMock.mock.calls.find(
      ([url]) => url === "/user/site-notification/set",
    ) as [string, RequestInit];
    expect(JSON.parse(String(setCall[1].body))).toEqual({
      site: SITE_ID,
      enabled: true,
      type: "percent_lowest",
      frequency: "week",
      method: "email",
      value: 15,
      comparison: "gte",
    });
    expect(antdMocks.message.success).toHaveBeenCalledWith(
      messages.alertSaved,
    );
  });

  it("shows disabled defaults when no settings exist", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: null });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledTimes(1);
    });
    expect(
      (screen.getByTestId("checkbox-enabled") as HTMLInputElement).checked,
    ).toBe(false);
    expect(screen.getByTestId("site-watch-settings-body")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("cancel reverts unsaved changes", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: RECORD });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);
    await waitFor(() => {
      expect(
        (screen.getByTestId("radio-day") as HTMLInputElement).checked,
      ).toBe(true);
    });

    fireEvent.click(screen.getByTestId("radio-week"));
    fireEvent.click(screen.getByRole("button", { name: messages.cancel }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: messages.save }),
      ).toBeNull();
    });
    expect(
      (screen.getByTestId("radio-day") as HTMLInputElement).checked,
    ).toBe(true);
    expect(
      (screen.getByTestId("radio-week") as HTMLInputElement).checked,
    ).toBe(false);
  });

  it("reports save failures", async () => {
    fetchBackendWithAuthMock.mockImplementation((url: string) => {
      if (url === "/user/site-notification/get") {
        return Promise.resolve({ data: RECORD });
      }
      return Promise.reject(new Error("boom"));
    });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);
    await waitFor(() => {
      expect(
        (screen.getByTestId("radio-day") as HTMLInputElement).checked,
      ).toBe(true);
    });

    fireEvent.click(screen.getByTestId("radio-week"));
    fireEvent.click(screen.getByRole("button", { name: messages.save }));

    await waitFor(() => {
      expect(antdMocks.message.error).toHaveBeenCalledWith(
        messages.alertSaveError,
      );
    });
  });

  it("allows disabling an existing enabled site alert and persists enabled: false", async () => {
    fetchBackendWithAuthMock.mockImplementation((url: string) => {
      if (url === "/user/site-notification/get") {
        return Promise.resolve({ data: RECORD });
      }
      return Promise.resolve({ data: { ...RECORD, enabled: false } });
    });

    render(<SiteNotificationPanel siteId={SITE_ID} messages={messages} />);
    await waitFor(() => {
      expect(
        (screen.getByTestId("checkbox-enabled") as HTMLInputElement).checked,
      ).toBe(true);
    });

    fireEvent.click(screen.getByTestId("checkbox-enabled"));

    await waitFor(() => {
      expect(
        (screen.getByTestId("checkbox-enabled") as HTMLInputElement).checked,
      ).toBe(false);
      expect(
        screen.getByRole("button", { name: messages.save }),
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: messages.save }));

    await waitFor(() => {
      expect(
        fetchBackendWithAuthMock.mock.calls.some(
          ([url]) => url === "/user/site-notification/set",
        ),
      ).toBe(true);
    });
    const setCall = fetchBackendWithAuthMock.mock.calls.find(
      ([url]) => url === "/user/site-notification/set",
    ) as [string, RequestInit];
    expect(JSON.parse(String(setCall[1].body))).toEqual({
      site: SITE_ID,
      enabled: false,
      type: "any",
      frequency: "day",
      method: "email",
      value: 0,
    });
  });
});
