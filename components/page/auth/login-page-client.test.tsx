import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  replaceMock,
  pushMock,
  messageSuccessMock,
  searchParamsHolder,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
  messageSuccessMock: vi.fn(),
  searchParamsHolder: { current: new URLSearchParams() },
}));

vi.mock("antd", () => {
  const FormContext = React.createContext<{
    form: {
      getFieldValue: (name: string) => unknown;
      setFieldValue: (name: string, value: unknown) => void;
      validateFields: () => Promise<Record<string, unknown>>;
    } | null;
  }>({ form: null });

  function createMockForm() {
    let values: Record<string, unknown> = {};
    return {
      getFieldValue: (name: string) => values[name],
      setFieldValue: (name: string, value: unknown) => {
        values = { ...values, [name]: value };
      },
      validateFields: async () => ({ ...values }),
    };
  }

  function useForm() {
    const ref = React.useRef<ReturnType<typeof createMockForm> | null>(null);
    if (!ref.current) {
      ref.current = createMockForm();
    }
    return [ref.current] as const;
  }

  const FormComponent = ({
    form,
    onFinish,
    children,
  }: {
    form?: ReturnType<typeof createMockForm>;
    onFinish?: () => void;
    children?: React.ReactNode;
  }) => (
    <FormContext.Provider value={{ form: form ?? null }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onFinish?.();
        }}
      >
        {children}
      </form>
    </FormContext.Provider>
  );

  const FormItem = ({
    name,
    label,
    children,
  }: {
    name?: string;
    label?: React.ReactNode;
    children?: React.ReactNode;
  }) => {
    const { form } = React.useContext(FormContext);

    if (name && form && React.isValidElement<Record<string, unknown>>(children)) {
      return (
        <div>
          {label}
          {React.cloneElement(children, {
            value: (form.getFieldValue(name) as string) ?? "",
            "data-field": name,
            onChange: (event: { target: { value: string } }) => {
              form.setFieldValue(name, event.target.value);
            },
          })}
        </div>
      );
    }

    return <>{children}</>;
  };

  const Form = Object.assign(FormComponent, { Item: FormItem, useForm });

  const InputBase = ({
    value,
    onChange,
    placeholder,
    type,
    "data-field": dataField,
  }: {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    placeholder?: string;
    type?: string;
    "data-field"?: string;
  }) => (
    <input
      data-testid={dataField ? `input-${dataField}` : undefined}
      type={type ?? "text"}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={onChange}
    />
  );

  const Input = Object.assign(InputBase, {
    Password: (props: {
      value?: string;
      onChange?: React.ChangeEventHandler<HTMLInputElement>;
      placeholder?: string;
      "data-field"?: string;
      size?: string;
    }) => <InputBase {...props} type="password" />,
  });

  const Button = ({
    children,
    onClick,
    htmlType,
    disabled,
    loading,
  }: {
    children?: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    htmlType?: "submit" | "button";
    disabled?: boolean;
    loading?: boolean;
  }) => (
    <button
      type={htmlType ?? "button"}
      onClick={onClick}
      disabled={disabled || loading}
      data-loading={loading ? "true" : "false"}
    >
      {children}
    </button>
  );

  const Alert = ({
    title,
    description,
  }: {
    title?: React.ReactNode;
    description?: React.ReactNode;
  }) => (
    <div role="alert">
      <span>{title}</span>
      {description ? <span>{description}</span> : null}
    </div>
  );

  return {
    Alert,
    Button,
    Form,
    Input,
    message: { success: messageSuccessMock },
  };
});

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { alt?: string }) => <img alt={alt ?? ""} />,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
  useSearchParams: () => searchParamsHolder.current,
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en" }),
}));

import { LoginPageClient } from "./login-page-client";

function buildAuthMock(overrides: Record<string, unknown> = {}) {
  return {
    user: null,
    profile: null,
    profileError: false,
    loading: false,
    configured: true,
    refreshProfile: vi.fn(),
    signin: vi.fn(async () => undefined),
    signup: vi.fn(async () => undefined),
    signinWithProvider: vi.fn(async () => undefined),
    signout: vi.fn(async () => undefined),
    sendPasswordReset: vi.fn(async () => undefined),
    resendVerification: vi.fn(),
    ...overrides,
  };
}

describe("LoginPageClient", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    replaceMock.mockReset();
    pushMock.mockReset();
    messageSuccessMock.mockReset();
    searchParamsHolder.current = new URLSearchParams();
    useAuthMock.mockReturnValue(buildAuthMock());
  });

  it("signs in with email credentials and redirects to the sanitized target", async () => {
    searchParamsHolder.current = new URLSearchParams("redirect=/item-list");
    const auth = buildAuthMock();
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.change(screen.getAllByTestId("input-email")[0], {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getAllByTestId("input-password")[0], {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(auth.signin).toHaveBeenCalledWith("user@example.com", "secret123");
    });
    expect(replaceMock).toHaveBeenCalledWith("/item-list");
  });

  it("shows a localized message when firebase rejects the credentials", async () => {
    const auth = buildAuthMock({
      signin: vi.fn(async () => {
        throw Object.assign(new Error("Firebase: Error (auth/invalid-credential)."), {
          code: "auth/invalid-credential",
        });
      }),
    });
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.change(screen.getAllByTestId("input-email")[0], {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getAllByTestId("input-password")[0], {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() => {
      expect(screen.getByText("Incorrect email or password.")).toBeInTheDocument();
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("ignores duplicate submits while a sign-in is in flight", async () => {
    let resolveSignin: (() => void) | undefined;
    const auth = buildAuthMock({
      signin: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSignin = resolve;
          }),
      ),
    });
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.change(screen.getAllByTestId("input-email")[0], {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getAllByTestId("input-password")[0], {
      target: { value: "secret123" },
    });

    const submitButton = screen.getByRole("button", { name: "Sign In" });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(auth.signin).toHaveBeenCalledTimes(1);
    });

    await act(async () => {
      resolveSignin?.();
    });
    expect(auth.signin).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith("/home");
  });

  it("signs up and routes to the verification notice", async () => {
    const auth = buildAuthMock();
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole("button", { name: /Sign Up →/ }));

    const emailInputs = screen.getAllByTestId("input-email");
    const passwordInputs = screen.getAllByTestId("input-password");
    fireEvent.change(emailInputs[1], { target: { value: "new@example.com" } });
    fireEvent.change(passwordInputs[1], { target: { value: "secret123" } });
    fireEvent.change(screen.getAllByTestId("input-confirm")[0], {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Sign Up" })[0]);

    await waitFor(() => {
      expect(auth.signup).toHaveBeenCalledWith("new@example.com", "secret123");
    });
    expect(pushMock).toHaveBeenCalledWith(
      "/verify-email-notice?email=new%40example.com",
    );
  });

  it("sends a password reset and returns to the sign-in mode", async () => {
    const auth = buildAuthMock();
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole("button", { name: "Forgot Password" }));

    const emailInputs = screen.getAllByTestId("input-email");
    fireEvent.change(emailInputs[2], { target: { value: "reset@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));

    await waitFor(() => {
      expect(auth.sendPasswordReset).toHaveBeenCalledWith("reset@example.com");
    });
    expect(messageSuccessMock).toHaveBeenCalledWith("Password reset email sent.");
    expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument();
  });

  it("signs out once and shows the cprofile notice", async () => {
    searchParamsHolder.current = new URLSearchParams("cprofile=1");
    const auth = buildAuthMock();
    useAuthMock.mockReturnValue(auth);

    const { rerender } = render(<LoginPageClient />);
    rerender(<LoginPageClient />);

    await waitFor(() => {
      expect(auth.signout).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText("Please log in again.")).toBeInTheDocument();
  });

  it("maps social sign-in failures to localized messages", async () => {
    const auth = buildAuthMock({
      signinWithProvider: vi.fn(async () => {
        throw Object.assign(new Error("popup closed"), {
          code: "auth/popup-closed-by-user",
        });
      }),
    });
    useAuthMock.mockReturnValue(auth);

    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));

    await waitFor(() => {
      expect(auth.signinWithProvider).toHaveBeenCalledWith("google");
    });
    expect(
      screen.getByText("The sign-in popup was closed before finishing."),
    ).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});