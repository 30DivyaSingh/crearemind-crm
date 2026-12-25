"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main>{children}</main>
      </div>
    </>
  );
}