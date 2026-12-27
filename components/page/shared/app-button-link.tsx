"use client";

import type { ButtonProps } from "antd";
import Link from "next/link";
import type * as React from "react";

import { startGlobalLoading } from "@/lib/global-loading-events";
import { cn } from "@/lib/utils";

type AppButtonLinkProps = Omit<ButtonProps, "href" | "onClick"> & {
  href: string;
  scroll?: boolean;
  replace?: boolean;
  loadingOnNavigate?: boolean;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
};

function isExternalHref(href: string) {
  return /^(https?:)?\/\//.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
}

function getSizeClasses(size: ButtonProps["size"]) {
  if (size === "small") {
    return "h-8 px-3 text-xs";
  }

  if (size === "large") {
    return "h-11 px-5 text-sm";
  }

  return "h-10 px-4 text-sm";
}

function getVariantClasses(type: ButtonProps["type"], danger?: boolean) {
  if (danger) {
    return type === "primary"
      ? "border border-[#dc2626] bg-[#dc2626] text-white hover:border-[#b91c1c] hover:bg-[#b91c1c] hover:text-white"
      : "border border-[#fca5a5] bg-[var(--sm-surface)] text-[#dc2626] hover:border-[#f87171] hover:bg-[#fef2f2] hover:text-[#dc2626] dark:border-rose-500/45 dark:text-rose-300 dark:hover:border-rose-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-200";
  }

  switch (type) {
    case "primary":
      return "sm-btn-primary shadow-xs";
    case "text":
      return "border border-transparent bg-transparent text-[var(--sm-text-secondary)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]";
    case "link":
      return "border border-transparent bg-transparent px-0 text-[var(--sm-link)] hover:text-[var(--sm-link-hover)] hover:underline";
    default:
      return "border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text)] hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]";
  }
}

export function AppButtonLink({
  href,
  scroll = true,
  replace = false,
  loadingOnNavigate = true,
  target,
  rel,
  onClick,
  children,
  icon,
  type = "default",
  size = "medium",
  block = false,
  danger = false,
  disabled = false,
  loading = false,
  className,
  style,
  "aria-label": ariaLabel,
  title,
  id,
}: AppButtonLinkProps) {
  const isDisabled = Boolean(disabled || loading);
  const resolvedClassName = cn(
    "inline-flex items-center justify-center gap-2 rounded-[var(--sm-radius-md)] font-semibold leading-none no-underline transition-colors select-none",
    getSizeClasses(size),
    getVariantClasses(type, danger),
    block && "w-full",
    isDisabled && "pointer-events-none opacity-60",
    className,
  );

  const content = (
    <>
      {icon ? (
        <span className="inline-flex shrink-0 items-center justify-center">
          {icon}
        </span>
      ) : null}
      {children !== undefined && children !== null ? <span>{children}</span> : null}
    </>
  );

  if (isDisabled) {
    return (
      <span
        id={id}
        role="link"
        aria-disabled="true"
        aria-label={ariaLabel}
        title={title}
        data-button-link="true"
        style={style}
        className={resolvedClassName}
      >
        {content}
      </span>
    );
  }

  const handleClick: React.MouseEventHandler<HTMLAnchorElement> = (event) => {
    onClick?.(event);

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      target === "_blank"
    ) {
      return;
    }

    if (loadingOnNavigate && !isExternalHref(href)) {
      startGlobalLoading();
    }
  };

  if (isExternalHref(href)) {
    const safeRel =
      target === "_blank"
        ? rel
          ? `${rel} noopener noreferrer`
          : "noopener noreferrer"
        : rel;

    return (
      <a
        id={id}
        href={href}
        target={target}
        rel={safeRel}
        aria-label={ariaLabel}
        title={title}
        data-button-link="true"
        style={style}
        className={resolvedClassName}
        onClick={handleClick}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      id={id}
      href={href}
      scroll={scroll}
      replace={replace}
      target={target}
      rel={rel}
      aria-label={ariaLabel}
      title={title}
      data-button-link="true"
      style={style}
      className={resolvedClassName}
      onClick={handleClick}
    >
      {content}
    </Link>
  );
}
