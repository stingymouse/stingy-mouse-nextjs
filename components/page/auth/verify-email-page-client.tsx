"use client";

import { Alert, Button, Spin, Statistic } from "antd";
import { applyActionCode } from "@firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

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
  const [error, setError] = useState("");
  const [countdownTarget] = useState(() => Date.now() + 5000);

  useEffect(() => {
    if (!auth) {
      void Promise.resolve().then(() => {
        setError(messages.firebaseNotConfigured);
        setLoading(false);
      });
      return;
    }

    if (!oobCode) {
      void Promise.resolve().then(() => {
        setError(messages.missingCode);
        setLoading(false);
      });
      return;
    }

    applyActionCode(auth, oobCode)
      .then(() => {
        setVerified(true);
      })
      .catch((error: Error) => {
        setVerified(false);
        setError(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [auth, messages.firebaseNotConfigured, messages.missingCode, oobCode]);

  return (
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {loading ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              {messages.validatingTitle}
            </h1>
            <p className="text-sm leading-7 text-slate-600">{messages.pleaseWait}</p>
            <Spin size="large" />
          </div>
        ) : verified ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              {messages.verifiedTitle}
            </h1>
            <p className="text-sm leading-7 text-slate-600">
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
            <Alert type="error" title={error} showIcon />
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              {messages.loginScreen}
            </Button>
          </div>
        )}
      </div>

      <div className="border border-[#d9eeee] bg-[linear-gradient(135deg,#e9fbfb,#f8ffff)] p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
          {messages.eyebrow}
        </p>
        <h2 className="mt-3 text-3xl font-semibold text-slate-900">
          {messages.sideTitle}
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
          {messages.sideDescription}
        </p>
      </div>
    </div>
  );
}
