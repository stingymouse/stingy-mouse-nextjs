"use client";

import { Alert, Button, Form, Input, message } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle } from "@fortawesome/free-brands-svg-icons";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

type Mode = "signin" | "signup" | "reset";

export function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).auth.login;
  const [mode, setMode] = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loginForm] = Form.useForm();
  const [signupForm] = Form.useForm();
  const [resetForm] = Form.useForm();
  const shouldResetCprofile = Boolean(searchParams?.get("cprofile"));

  useEffect(() => {
    if (!auth.loading && auth.profile) {
      router.replace("/home");
    }
  }, [auth.loading, auth.profile, router]);

  useEffect(() => {
    if (shouldResetCprofile) {
      auth.signout().finally(() => {
        setError(messages.cprofileReset);
      });
    }
  }, [auth, messages.cprofileReset, shouldResetCprofile]);

  async function onEmailSignin() {
    try {
      const values = await loginForm.validateFields();
      setLoading(true);
      setError("");
      await auth.signin(values.email, values.password);
      router.replace("/home");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function onEmailSignup() {
    try {
      const values = await signupForm.validateFields();
      setLoading(true);
      setError("");
      await auth.signup(values.email, values.password);
      router.push("/verify-email-notice");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function onResetPassword() {
    try {
      const values = await resetForm.validateFields();
      setLoading(true);
      setError("");
      await auth.sendPasswordReset(values.email);
      message.success(messages.passwordResetSent);
      setMode("signin");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function onGoogleSignin() {
    try {
      setLoading(true);
      setError("");
      await auth.signinWithGoogle();
      router.replace("/home");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="grid gap-6 xl:grid-cols-[0.95fr_0.65fr]">
      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
          {messages.eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">
          {mode === "signin"
            ? messages.signinTitle
            : mode === "signup"
              ? messages.signupTitle
              : messages.resetTitle}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
          {messages.description}
        </p>

        {!auth.configured ? (
          <Alert
            className="mt-6"
            type="warning"
            title={messages.firebaseNotConfigured}
            description={messages.firebaseEnvHint}
            showIcon
          />
        ) : null}

        {error ? (
          <Alert className="mt-6" type="error" title={error} showIcon />
        ) : null}

        <div className="mt-8" style={{ display: mode === "signin" ? "block" : "none" }}>
          <Form form={loginForm} layout="vertical">
            <Form.Item
              name="email"
              label={messages.emailLabel}
              rules={[
                { required: true, message: messages.emailRequired },
                { type: "email", message: messages.invalidEmail },
              ]}
            >
              <Input size="large" placeholder={messages.emailPlaceholder} />
            </Form.Item>
            <Form.Item
              name="password"
              label={messages.passwordLabel}
              rules={[
                { required: true, message: messages.passwordRequired },
                { min: 6, message: messages.passwordMin },
              ]}
            >
              <Input.Password size="large" placeholder={messages.passwordPlaceholder} />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onEmailSignin}>
                {messages.signIn}
              </Button>
              <Button size="large" onClick={() => setMode("signup")}>
                {messages.signUp}
              </Button>
              <Button size="large" onClick={() => setMode("reset")}>
                {messages.forgotPassword}
              </Button>
            </div>
          </Form>
        </div>

        <div className="mt-8" style={{ display: mode === "signup" ? "block" : "none" }}>
          <Form form={signupForm} layout="vertical">
            <Form.Item
              name="email"
              label={messages.emailLabel}
              rules={[
                { required: true, message: messages.emailRequired },
                { type: "email", message: messages.invalidEmail },
              ]}
            >
              <Input size="large" placeholder={messages.emailPlaceholder} />
            </Form.Item>
            <Form.Item
              name="password"
              label={messages.passwordLabel}
              rules={[
                { required: true, message: messages.passwordRequired },
                { min: 6, message: messages.passwordMin },
              ]}
            >
              <Input.Password size="large" placeholder={messages.passwordPlaceholder} />
            </Form.Item>
            <Form.Item
              name="confirm"
              dependencies={["password"]}
              rules={[
                { required: true, message: messages.confirmRequired },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }

                    return Promise.reject(
                      new Error(messages.passwordMismatch),
                    );
                  },
                }),
              ]}
            >
              <Input.Password size="large" placeholder={messages.confirmPlaceholder} />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onEmailSignup}>
                {messages.signUp}
              </Button>
              <Button size="large" onClick={() => setMode("signin")}>
                {messages.backToSignIn}
              </Button>
            </div>
          </Form>
        </div>

        <div className="mt-8" style={{ display: mode === "reset" ? "block" : "none" }}>
          <Form form={resetForm} layout="vertical">
            <Form.Item
              name="email"
              label={messages.emailLabel}
              rules={[
                { required: true, message: messages.emailRequired },
                { type: "email", message: messages.invalidEmail },
              ]}
            >
              <Input size="large" placeholder={messages.emailPlaceholder} />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onResetPassword}>
                {messages.resetPassword}
              </Button>
              <Button size="large" onClick={() => setMode("signin")}>
                {messages.backToSignIn}
              </Button>
            </div>
          </Form>
        </div>

      </div>

      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <h2 className="text-xl font-semibold text-slate-900">{messages.socialTitle}</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          {messages.socialDescription}
        </p>
        <div className="mt-6">
          <Button
            size="large"
            loading={loading}
            onClick={onGoogleSignin}
            icon={<FontAwesomeIcon icon={faGoogle} />}
          >
            {messages.googleSignIn}
          </Button>
        </div>
      </div>
    </section>
  );
}
