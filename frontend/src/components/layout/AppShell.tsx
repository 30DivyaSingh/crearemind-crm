"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import { ApiError } from "@/services/api";
import { getCurrentUser } from "@/services/auth";
import type { User } from "@/services/auth";
import { clearSession, getToken } from "@/services/session";

type Status = "checking" | "ready" | "error";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/login";

  const [status, setStatus] = useState<Status>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (isLogin) return;

    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    getCurrentUser(token)
      .then((result) => {
        if (cancelled) return;
        setUser(result.user);
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace("/login");
        } else {
          setStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLogin, router, attempt]);

  function handleLogout() {
    clearSession();
    setUser(null);
    setStatus("checking");
    router.replace("/login");
  }

  function handleRetry() {
    setStatus("checking");
    setAttempt((value) => value + 1);
  }

  if (isLogin) {
    return <main className="flex-1">{children}</main>;
  }

  if (status === "checking") {
    return (
      <main className="flex-1 p-6" role="status">
        Checking your session...
      </main>
    );
  }

  if (status === "error" || !user) {
    return (
      <main className="flex-1 p-6" role="alert">
        <p className="mb-3">Cannot verify your session. Please check the server and try again.</p>
        <Button onClick={handleRetry}>Retry</Button>
      </main>
    );
  }

  return (
    <>
      <Sidebar userName={user.name} role={user.role} onLogout={handleLogout} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main>{children}</main>
      </div>
    </>
  );
}