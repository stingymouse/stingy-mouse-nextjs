import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginPageClient } from "@/components/page/auth/login-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Sign In",
  "Sign in to your StingyMouse account to manage watches, price alerts, and messages.",
);

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageClient />
    </Suspense>
  );
}
