"use client";

import { Button } from "antd";
import { useRouter } from "next/navigation";

export default function VerifyEmailNoticePage() {
  const router = useRouter();

  return (
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <h1 className="text-2xl font-semibold text-slate-900">
          Check your email
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          StingyMouse has sent an email verification link. Please open that email
          and finish verification before logging in.
        </p>
        <div className="mt-6">
          <Button type="primary" size="large" onClick={() => router.push("/login")}>
            Go to Login
          </Button>
        </div>
      </div>

      <div className="border border-[#d9eeee] bg-[linear-gradient(135deg,#e9fbfb,#f8ffff)] p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
          Verification Notice
        </p>
        <h2 className="mt-3 text-3xl font-semibold text-slate-900">
          One more step before sign-in.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
          This keeps the legacy `/verify-email-notice` route working, but it now
          supports the real Firebase signup flow instead of being a placeholder.
        </p>
      </div>
    </div>
  );
}
