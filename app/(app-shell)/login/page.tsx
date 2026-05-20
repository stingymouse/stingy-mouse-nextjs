import { Suspense } from "react";

import { LoginPageClient } from "@/components/page/auth/login-page-client";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageClient />
    </Suspense>
  );
}
