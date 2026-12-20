"use client";

import { Spin } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

export function LogoutPageClient() {
  const { signout } = useAuth();
  const router = useRouter();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).auth.logout;
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;

    void signout()
      .catch(() => undefined)
      .finally(() => {
        router.replace("/login");
      });
  }, [router, signout]);

  return (
    <div className="border border-[#d9eeee] bg-white px-8 py-16 text-center shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <h1 className="text-2xl font-semibold text-slate-900">{messages.title}</h1>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        {messages.description}
      </p>
      <div className="mt-6 flex justify-center">
        <Spin size="large" />
      </div>
    </div>
  );
}
