"use client";

import { useEffect } from "react";
import { Button } from "antd";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useLocale } from "@/components/providers/locale-provider";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalRouteError({ error, reset }: ErrorPageProps) {
  const { locale } = useLocale();
  const isZh = locale === "zh-Hant";

  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-[#f3c9c9] bg-[linear-gradient(135deg,#ffffff,#fff7f7)] px-6 py-10 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#b44949]">
          {isZh ? "發生錯誤" : "Something went wrong"}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          {isZh ? "無法載入這個頁面" : "We couldn't load this page"}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          {isZh
            ? "連線後端資料時發生暫時性問題。你可以重新嘗試載入，或返回首頁繼續瀏覽。"
            : "A temporary issue interrupted loading this page. Try again or head back to the home dashboard."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            type="primary"
            size="large"
            onClick={() => reset()}
            className="!rounded-full !border-[#00b3b3] !bg-[#00b3b3] !px-5 !text-sm !font-semibold !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
          >
            {isZh ? "重試" : "Try again"}
          </Button>
          <AppButtonLink
            href="/home"
            size="large"
            className="!rounded-full !border-slate-200 !px-5 !text-sm !font-semibold !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
          >
            {isZh ? "返回首頁" : "Back to Home"}
          </AppButtonLink>
        </div>
      </div>
    </section>
  );
}
