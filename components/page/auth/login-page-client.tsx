"use client";

import { Alert, App, Button, Form, Input } from "antd";
import {
  FacebookFilled,
  GithubOutlined,
  GoogleOutlined,
  XOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { resolveAuthErrorCode, resolveAuthErrorMessage } from "@/lib/auth-error-messages";

type Mode = "signin" | "signup" | "reset";
type SocialProviderName = "google" | "facebook" | "twitter" | "github";

export function LoginPageClient() {
  const router = useRouter();
  const { message } = App.useApp();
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
  const redirectTarget = sanitizeRedirectPath(searchParams?.get("redirect"), "/home");
  const cprofileResetHandledRef = useRef(false);
  const profileRecoveryAttemptedRef = useRef(false);
  const submitInFlightRef = useRef(false);

  useEffect(() => {
    if (!auth.loading && auth.profile) {
      router.replace(redirectTarget);
    }
  }, [auth.loading, auth.profile, redirectTarget, router]);

  useEffect(() => {
    if (
      !auth.loading &&
      !auth.profile &&
      auth.user &&
      auth.profileError &&
      !shouldResetCprofile &&
      !profileRecoveryAttemptedRef.current
    ) {
      profileRecoveryAttemptedRef.current = true;
      void auth.refreshProfile().catch(() => undefined);
    }
  }, [auth, shouldResetCprofile]);

  useEffect(() => {
    if (!shouldResetCprofile || cprofileResetHandledRef.current) {
      return;
    }
    cprofileResetHandledRef.current = true;
    void auth
      .signout()
      .catch(() => undefined)
      .finally(() => {
        setError(messages.cprofileReset);
      });
  }, [auth, messages.cprofileReset, shouldResetCprofile]);

  async function runGuardedSubmit(action: () => Promise<void>) {
    if (submitInFlightRef.current) {
      return;
    }
    submitInFlightRef.current = true;
    try {
      await action();
    } finally {
      submitInFlightRef.current = false;
    }
  }

  async function onEmailSignin() {
    await runGuardedSubmit(async () => {
      let submittedEmail = "";
      try {
        const values = await loginForm.validateFields();
        submittedEmail = typeof values.email === "string" ? values.email : "";
        setLoading(true);
        setError("");
        await auth.signin(values.email, values.password);
        router.replace(redirectTarget);
      } catch (error) {
        if (resolveAuthErrorCode(error) === "auth/email-not-verified") {
          router.push(
            `/verify-email-notice?email=${encodeURIComponent(submittedEmail)}`,
          );
          return;
        }
        const resolvedMessage = resolveAuthErrorMessage(error, messages);
        if (resolvedMessage) {
          setError(resolvedMessage);
        }
      } finally {
        setLoading(false);
      }
    });
  }

  async function onEmailSignup() {
    await runGuardedSubmit(async () => {
      try {
        const values = await signupForm.validateFields();
        setLoading(true);
        setError("");
        await auth.signup(values.email, values.password);
        router.push(`/verify-email-notice?email=${encodeURIComponent(values.email)}`);
      } catch (error) {
        const resolvedMessage = resolveAuthErrorMessage(error, messages);
        if (resolvedMessage) {
          setError(resolvedMessage);
        }
      } finally {
        setLoading(false);
      }
    });
  }

  async function onResetPassword() {
    await runGuardedSubmit(async () => {
      try {
        const values = await resetForm.validateFields();
        setLoading(true);
        setError("");
        await auth.sendPasswordReset(values.email);
        message.success(messages.passwordResetSent);
        setMode("signin");
      } catch (error) {
        const resolvedMessage = resolveAuthErrorMessage(error, messages);
        if (resolvedMessage) {
          setError(resolvedMessage);
        }
      } finally {
        setLoading(false);
      }
    });
  }

  async function onSocialSignin(providerName: SocialProviderName) {
    await runGuardedSubmit(async () => {
      try {
        setLoading(true);
        setError("");
        await auth.signinWithProvider(providerName);
        router.replace(redirectTarget);
      } catch (error) {
        const resolvedMessage = resolveAuthErrorMessage(error, messages);
        if (resolvedMessage) {
          setError(resolvedMessage);
        }
      } finally {
        setLoading(false);
      }
    });
  }

  const socialProviders = [
    {
      key: "google" as const,
      icon: <GoogleOutlined aria-hidden="true" className="text-sm" />,
      label: messages.googleSignIn,
    },
    {
      key: "github" as const,
      icon: <GithubOutlined aria-hidden="true" className="text-sm" />,
      label: messages.githubSignIn,
    },
    {
      key: "twitter" as const,
      icon: <XOutlined aria-hidden="true" className="text-sm" />,
      label: messages.twitterSignIn,
    },
    {
      key: "facebook" as const,
      icon: <FacebookFilled aria-hidden="true" className="text-sm" />,
      label: messages.facebookSignIn,
    },
  ];

  return (
    <section className="mx-auto max-w-4xl">
      <div className="sm-card overflow-hidden">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="p-6 sm:p-9">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-brand-200)] bg-[var(--sm-brand-50)]">
                <Image
                  src="/assets/theme-mouse/logo.svg"
                  alt="StingyMouse"
                  width={22}
                  height={22}
                  className="h-5 w-5 object-contain"
                />
              </span>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
                {messages.eyebrow}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--sm-text)] sm:text-3xl">
              {mode === "signin"
                ? messages.signinTitle
                : mode === "signup"
                  ? messages.signupTitle
                  : messages.resetTitle}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {messages.description}
            </p>

            {redirectTarget !== "/home" ? (
              <Alert
                className="mt-5"
                type="info"
                title={messages.redirectNotice}
                showIcon
              />
            ) : null}

            {!auth.configured ? (
              <Alert
                className="mt-5"
                type="warning"
                title={messages.firebaseNotConfigured}
                description={messages.firebaseEnvHint}
                showIcon
              />
            ) : null}

            {error ? (
              <Alert className="mt-5" type="error" title={error} showIcon />
            ) : null}

            <div className="mt-6 [&_.ant-form-item-label>label]:w-full" style={{ display: mode === "signin" ? "block" : "none" }}>
              <Form
                name="signin"
                form={loginForm}
                layout="vertical"
                requiredMark={false}
                onFinish={onEmailSignin}
              >
                <Form.Item
                  name="email"
                  label={
                    <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {messages.emailLabel}
                    </span>
                  }
                  rules={[
                    { required: true, message: messages.emailRequired },
                    { type: "email", message: messages.invalidEmail },
                  ]}
                >
                  <Input
                    type="email"
                    autoComplete="email"
                    size="large"
                    placeholder={messages.emailPlaceholder}
                  />
                </Form.Item>
                <Form.Item
                  name="password"
                  label={
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                        {messages.passwordLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMode("reset")}
                        className="inline-flex min-h-9 cursor-pointer items-center px-1 text-xs font-semibold text-[var(--sm-link)] hover:underline sm:min-h-0"
                      >
                        {messages.forgotPassword}
                      </button>
                    </div>
                  }
                  rules={[
                    { required: true, message: messages.passwordRequired },
                    { min: 6, message: messages.passwordMin },
                  ]}
                >
                  <Input.Password
                    autoComplete="current-password"
                    size="large"
                    placeholder={messages.passwordPlaceholder}
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={loading}
                  className="mt-2"
                >
                  {messages.signIn}
                </Button>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--sm-border-subtle)] pt-4 text-sm">
                  <span className="text-[var(--sm-text-muted)]">{messages.signupTitle}?</span>
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="inline-flex min-h-10 cursor-pointer items-center px-1 font-semibold text-[var(--sm-link)] hover:underline sm:min-h-0"
                  >
                    {messages.signUp} →
                  </button>
                </div>
              </Form>
            </div>

            <div className="mt-6" style={{ display: mode === "signup" ? "block" : "none" }}>
              <Form
                name="signup"
                form={signupForm}
                layout="vertical"
                requiredMark={false}
                onFinish={onEmailSignup}
              >
                <Form.Item
                  name="email"
                  label={
                    <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {messages.emailLabel}
                    </span>
                  }
                  rules={[
                    { required: true, message: messages.emailRequired },
                    { type: "email", message: messages.invalidEmail },
                  ]}
                >
                  <Input
                    type="email"
                    autoComplete="email"
                    size="large"
                    placeholder={messages.emailPlaceholder}
                  />
                </Form.Item>
                <Form.Item
                  name="password"
                  label={
                    <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {messages.passwordLabel}
                    </span>
                  }
                  rules={[
                    { required: true, message: messages.passwordRequired },
                    { min: 6, message: messages.passwordMin },
                  ]}
                >
                  <Input.Password
                    autoComplete="new-password"
                    size="large"
                    placeholder={messages.passwordPlaceholder}
                  />
                </Form.Item>
                <Form.Item
                  name="confirm"
                  label={
                    <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {messages.confirmPlaceholder}
                    </span>
                  }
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
                  <Input.Password
                    autoComplete="new-password"
                    size="large"
                    placeholder={messages.confirmPlaceholder}
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={loading}
                >
                  {messages.signUp}
                </Button>

                <div className="mt-5 flex items-center justify-end border-t border-[var(--sm-border-subtle)] pt-4 text-sm">
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="inline-flex min-h-10 cursor-pointer items-center px-1 font-semibold text-[var(--sm-link)] hover:underline sm:min-h-0"
                  >
                    ← {messages.backToSignIn}
                  </button>
                </div>
              </Form>
            </div>

            <div className="mt-6" style={{ display: mode === "reset" ? "block" : "none" }}>
              <Form
                name="reset"
                form={resetForm}
                layout="vertical"
                requiredMark={false}
                onFinish={onResetPassword}
              >
                <Form.Item
                  name="email"
                  label={
                    <span className="text-xs font-semibold text-[var(--sm-text-secondary)]">
                      {messages.emailLabel}
                    </span>
                  }
                  rules={[
                    { required: true, message: messages.emailRequired },
                    { type: "email", message: messages.invalidEmail },
                  ]}
                >
                  <Input
                    type="email"
                    autoComplete="email"
                    size="large"
                    placeholder={messages.emailPlaceholder}
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={loading}
                >
                  {messages.resetPassword}
                </Button>

                <div className="mt-5 flex items-center justify-end border-t border-[var(--sm-border-subtle)] pt-4 text-sm">
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="inline-flex min-h-10 cursor-pointer items-center px-1 font-semibold text-[var(--sm-link)] hover:underline sm:min-h-0"
                  >
                    ← {messages.backToSignIn}
                  </button>
                </div>
              </Form>
            </div>
          </div>

          <div className="flex flex-col justify-center border-t border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-6 sm:p-9 lg:border-t-0 lg:border-l">
            <div>
              <h2 className="text-lg font-bold text-[var(--sm-text)]">
                {messages.socialTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
                {messages.socialDescription}
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                {socialProviders.map((provider) => (
                  <Button
                    key={provider.key}
                    size="large"
                    block
                    loading={loading}
                    onClick={() => onSocialSignin(provider.key)}
                    icon={provider.icon}
                    className="!justify-start !px-4"
                  >
                    {provider.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
