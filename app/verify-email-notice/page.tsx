"use client";

"use client";

import { Button } from "antd";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

export default function VerifyEmailNoticePage() {
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).auth.verifyNotice;

  return (
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="border border-[#d9eeee] bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <h1 className="text-2xl font-semibold text-slate-900">
          {messages.title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          {messages.description}
        </p>
        <div className="mt-6">
          <Button type="primary" size="large" onClick={() => router.push("/login")}>
            {messages.cta}
          </Button>
        </div>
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
