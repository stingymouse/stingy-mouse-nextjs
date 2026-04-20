"use client";

import { Spin } from "antd";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/providers/auth-provider";

export function LogoutPageClient() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    auth.signout().finally(() => {
      router.replace("/login");
    });
  }, [auth, router]);

  return (
    <div className="border border-[#d9eeee] bg-white px-8 py-16 text-center shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <h1 className="text-2xl font-semibold text-slate-900">Signing you out</h1>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        Closing the Firebase session and returning to login.
      </p>
      <div className="mt-6 flex justify-center">
        <Spin size="large" />
      </div>
    </div>
  );
}
