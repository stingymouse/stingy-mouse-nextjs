"use client";

import { Alert, Button, Spin, Statistic } from "antd";
import { applyActionCode } from "firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { getFirebaseAuth } from "@/lib/firebase-client";

export function VerifyEmailPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = getFirebaseAuth();
  const oobCode = searchParams.get("oobCode");
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [countdownTarget] = useState(() => Date.now() + 5000);

  useEffect(() => {
    if (!auth) {
      Promise.resolve().then(() => {
        setError("Firebase is not configured.");
        setLoading(false);
      });
      return;
    }

    if (!oobCode) {
      Promise.resolve().then(() => {
        setError("No verification code was provided.");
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
  }, [auth, oobCode]);

  return (
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {loading ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              Validating Email Link
            </h1>
            <p className="text-sm leading-7 text-slate-600">Please wait...</p>
            <Spin size="large" />
          </div>
        ) : verified ? (
          <div className="space-y-6 text-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              Your email address is verified.
            </h1>
            <p className="text-sm leading-7 text-slate-600">
              You can head back to login and continue into StingyMouse.
            </p>
            <Statistic.Countdown
              value={countdownTarget}
              format="s"
              onFinish={() => router.push("/login")}
            />
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              Login Screen
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <Alert type="error" message={error} showIcon />
            <Button type="primary" size="large" onClick={() => router.push("/login")}>
              Login Screen
            </Button>
          </div>
        )}
      </div>

      <div className="border border-[#d9eeee] bg-[linear-gradient(135deg,#e9fbfb,#f8ffff)] p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
          Email Verification
        </p>
        <h2 className="mt-3 text-3xl font-semibold text-slate-900">
          Finish account activation here.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
          This route now applies the Firebase email verification action code instead
          of acting as a placeholder.
        </p>
      </div>
    </div>
  );
}
