"use client";

import { Alert, Button, Form, Input, message } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle } from "@fortawesome/free-brands-svg-icons";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/providers/auth-provider";

type Mode = "signin" | "signup" | "reset";

export function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loginForm] = Form.useForm();
  const [signupForm] = Form.useForm();
  const [resetForm] = Form.useForm();

  useEffect(() => {
    if (!auth.loading && auth.profile) {
      router.replace("/home");
    }
  }, [auth.loading, auth.profile, router]);

  useEffect(() => {
    if (searchParams.get("cprofile")) {
      auth.signout().finally(() => {
        setError("Please log in again.");
      });
    }
  }, [auth, searchParams]);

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
      message.success("Password reset email sent.");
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
          Account Access
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">
          {mode === "signin"
            ? "Sign in to StingyMouse"
            : mode === "signup"
              ? "Create your account"
              : "Reset your password"}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
          This page now uses the same Firebase-based authentication model as the
          legacy React app, then restores or creates your StingyMouse backend profile.
        </p>

        {!auth.configured ? (
          <Alert
            className="mt-6"
            type="warning"
            message="Firebase is not configured in this Next app yet."
            description="Add NEXT_PUBLIC_FIREBASE_* environment variables before using login."
            showIcon
          />
        ) : null}

        {error ? (
          <Alert className="mt-6" type="error" message={error} showIcon />
        ) : null}

        <div className="mt-8" style={{ display: mode === "signin" ? "block" : "none" }}>
          <Form form={loginForm} layout="vertical">
            <Form.Item
              name="email"
              label="Your Account / Email:"
              rules={[
                { required: true, message: "Please input your email" },
                { type: "email", message: "Invalid email address" },
              ]}
            >
              <Input size="large" placeholder="Your Account / Email" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Password:"
              rules={[
                { required: true, message: "Please input your password" },
                { min: 6, message: "Password is 6 or more characters" },
              ]}
            >
              <Input.Password size="large" placeholder="Password" />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onEmailSignin}>
                Sign In
              </Button>
              <Button size="large" onClick={() => setMode("signup")}>
                Sign Up
              </Button>
              <Button size="large" onClick={() => setMode("reset")}>
                Forgot Password
              </Button>
            </div>
          </Form>
        </div>

        <div className="mt-8" style={{ display: mode === "signup" ? "block" : "none" }}>
          <Form form={signupForm} layout="vertical">
            <Form.Item
              name="email"
              label="Your Account / Email:"
              rules={[
                { required: true, message: "Please input your email" },
                { type: "email", message: "Invalid email address" },
              ]}
            >
              <Input size="large" placeholder="Your Account / Email" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Password:"
              rules={[
                { required: true, message: "Please input your password" },
                { min: 6, message: "Password is 6 or more characters" },
              ]}
            >
              <Input.Password size="large" placeholder="Password" />
            </Form.Item>
            <Form.Item
              name="confirm"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }

                    return Promise.reject(
                      new Error("The two passwords that you entered do not match."),
                    );
                  },
                }),
              ]}
            >
              <Input.Password size="large" placeholder="Confirm password" />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onEmailSignup}>
                Sign Up
              </Button>
              <Button size="large" onClick={() => setMode("signin")}>
                Back to Sign In
              </Button>
            </div>
          </Form>
        </div>

        <div className="mt-8" style={{ display: mode === "reset" ? "block" : "none" }}>
          <Form form={resetForm} layout="vertical">
            <Form.Item
              name="email"
              label="Your Account / Email:"
              rules={[
                { required: true, message: "Please input your email" },
                { type: "email", message: "Invalid email address" },
              ]}
            >
              <Input size="large" placeholder="Your Account / Email" />
            </Form.Item>
            <div className="flex flex-wrap gap-3">
              <Button type="primary" size="large" loading={loading} onClick={onResetPassword}>
                Reset Password
              </Button>
              <Button size="large" onClick={() => setMode("signin")}>
                Back to Sign In
              </Button>
            </div>
          </Form>
        </div>

      </div>

      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <h2 className="text-xl font-semibold text-slate-900">Social Sign-in</h2>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          Google sign-in is wired first here because it maps cleanly to the Firebase
          provider flow already used in the legacy app.
        </p>
        <div className="mt-6">
          <Button
            size="large"
            loading={loading}
            onClick={onGoogleSignin}
            icon={<FontAwesomeIcon icon={faGoogle} />}
          >
            Google Login
          </Button>
        </div>
      </div>
    </section>
  );
}
