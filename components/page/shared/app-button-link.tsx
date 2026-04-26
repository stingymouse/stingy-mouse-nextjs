"use client";

import type { ButtonProps } from "antd";
import { Button } from "antd";
import { useRouter } from "next/navigation";

import { startGlobalLoading } from "@/lib/global-loading-events";

type AppButtonLinkProps = Omit<ButtonProps, "href"> & {
  href: string;
  scroll?: boolean;
  replace?: boolean;
  loadingOnNavigate?: boolean;
  target?: string;
  rel?: string;
};

function isExternalHref(href: string) {
  return /^(https?:)?\/\//.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
}

export function AppButtonLink({
  href,
  scroll = true,
  replace = false,
  loadingOnNavigate = false,
  target,
  rel,
  onClick,
  ...buttonProps
}: AppButtonLinkProps) {
  const router = useRouter();

  return (
    <Button
      {...buttonProps}
      onClick={(event) => {
        onClick?.(event);

        if (event.isDefaultPrevented()) {
          return;
        }

        if (buttonProps.disabled || buttonProps.loading) {
          return;
        }

        const openInNewTab =
          target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey;

        if (loadingOnNavigate) {
          startGlobalLoading();
        }

        if (isExternalHref(href)) {
          if (openInNewTab) {
            window.open(
              href,
              "_blank",
              rel?.includes("noreferrer") ? "noreferrer" : "noopener",
            );
            return;
          }

          window.location.assign(href);
          return;
        }

        if (openInNewTab) {
          window.open(href, "_blank", "noopener,noreferrer");
          return;
        }

        if (replace) {
          router.replace(href, { scroll });
          return;
        }

        router.push(href, { scroll });
      }}
    />
  );
}
