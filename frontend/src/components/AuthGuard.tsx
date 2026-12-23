"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { dashboardPathForRole, useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";

interface AuthGuardProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export function AuthGuard({ allowedRole, children }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/auth/${allowedRole}/login`);
      return;
    }
    if (user.role !== allowedRole) {
      router.replace(dashboardPathForRole(user.role));
    }
  }, [user, loading, allowedRole, router]);

  if (loading || !user || user.role !== allowedRole) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-blue-700" />
        <p className="text-sm font-medium">Verifying your session…</p>
      </div>
    );
  }

  return <>{children}</>;
}
