"use client";

import { useEffect, useRef, useState } from "react";
import { CheckOutlined, ShareAltOutlined } from "@ant-design/icons";
import { Button } from "antd";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";

type EntityShareButtonProps = {
  title: string;
  path?: string;
};

export function EntityShareButton({ title, path }: EntityShareButtonProps) {
  const locale = useLocaleOrDefault();
  const shareCopy = getEntityDetailMessages(locale).share;
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleShare() {
    if (typeof window === "undefined") {
      return;
    }

    const url = path ? new URL(path, window.location.origin).toString() : window.location.href;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof navigator.share === "function") {
        await navigator.share({ title, url });
      }
      setCopied(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore user-cancelled share sheet or denied clipboard permissions.
    }
  }

  return (
    <Button
      type="default"
      onClick={() => {
        void handleShare();
      }}
      icon={copied ? <CheckOutlined aria-hidden="true" /> : <ShareAltOutlined aria-hidden="true" />}
      aria-label={formatMessage(
        copied ? shareCopy.copiedLinkAria : shareCopy.copyLinkAria,
        { title },
      )}
    >
      {copied ? shareCopy.copied : shareCopy.share}
    </Button>
  );
}
