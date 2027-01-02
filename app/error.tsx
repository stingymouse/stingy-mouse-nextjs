"use client";

import { useEffect } from "react";
import { Button } from "antd";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalRouteError({ error, reset }: ErrorPageProps) {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale).error;

  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <section className="space-y-6">
      <div className="sm-card border-[var(--sm-accent-coral)]/40 px-6 py-10 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--sm-accent-coral)]">
          {messages.eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--sm-text)] sm:text-4xl">
          {messages.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--sm-text-secondary)]">
          {messages.description}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            type="primary"
            size="large"
            onClick={() => reset()}
            className="!px-5 !text-sm !font-semibold !shadow-none"
          >
            {messages.retry}
          </Button>
          <AppButtonLink href="/home" size="large" className="!px-5">
            {messages.backHome}
          </AppButtonLink>
        </div>
      </div>
    </section>
  );
}
