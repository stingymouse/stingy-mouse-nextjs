"use client";

import { Alert, Button, Spin, Statistic } from "antd";
import { applyActionCode } from "@firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getFirebaseAuth } from "@/lib/firebase-client";

export function VerifyEmailPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).auth.verify;
  const auth = getFirebaseAuth();
  const oobCode = searchParams?.get("oobCode") ?? null;
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [errorCode, setErrorCode] = useState<"notConfigured" | "missingCode" | null>(null);
  const [error, setError] = useState("");
  const [countdownTarget, setCountdownTarget] = useState<number>(() => Date.now() + 5000);
  const appliedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!auth) {
      void Promise.resolve().then(() => {
        setErrorCode("notConfigured");
        setLoading(false);
      });
      return;
    }

    if (!oobCode) {
      void Promise.resolve().then(() => {
        setErrorCode("missingCode");
        setLoading(false);
      });
      return;
    }

    if (appliedCodeRef.current === oobCode) {
      return;
    }
    appliedCodeRef.current = oobCode;

    let cancelled = false;
    applyActionCode(auth, oobCode)
      .then(() => {
        if (cancelled) {
          return;
        }
        setCountdownTarget(Date.now() + 5000);
        setVerified(true);
      })
      .catch((verifyError: Error) => {
        if (cancelled) {
          return;
        }
        setVerified(false);
        setError(verifyError.message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [auth, oobCode]);

  const resolvedError =
    errorCode === "notConfigured"
      ? messages.firebaseNotConfigured
      : errorCode === "missingCode"
        ? messages.missingCode
        : error;

  return (
    <section className="mx-auto grid max-w-4xl gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="sm-card p-8">
        {loading ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-[var(--sm-text)]">
              {messages.validatingTitle}
            </h1>
            <p className="text-sm leading-7 text-[var(--sm-text-secondary)]">{messages.pleaseWait}</p>
            <Spin size="large" />
          </div>
        ) : verified ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-[var(--sm-text)]">
              {messages.verifiedTitle}
            </h1>
            <p className="text-sm leading-7 text-[var(--sm-text-secondary)]">
              {messages.verifiedDescription}
            </p>
            <Statistic.Timer
              type="countdown"
              value={countdownTarget}
              format="s"
              onFinish={() => router.push("/login")}
            />
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              {messages.loginScreen}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <Alert type="error" title={resolvedError} showIcon />
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              {messages.loginScreen}
            </Button>
          </div>
        )}
      </div>

      <div className="sm-hero p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--sm-link)]">
          {messages.eyebrow}
        </p>
        <h2 className="mt-3 text-3xl font-semibold text-[var(--sm-text)]">
          {messages.sideTitle}
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--sm-text-secondary)]">
          {messages.sideDescription}
        </p>
      </div>
    </section>
  );
}
