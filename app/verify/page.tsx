import { Suspense } from "react";

import { VerifyEmailPageClient } from "@/components/page/auth/verify-email-page-client";

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailPageClient />
    </Suspense>
  );
}
