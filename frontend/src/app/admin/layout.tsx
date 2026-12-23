"use client";

import React from "react";
import {
  BarChart3,
  Calendar,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Settings,
  Star,
  Users,
  Wrench,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/technicians", label: "Technicians", icon: Wrench },
  { href: "/admin/repairs", label: "Repair Requests", icon: ClipboardList },
  { href: "/admin/bookings", label: "Bookings", icon: Calendar },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRole="admin">
      <DashboardShell portalTitle="Admin Management" navItems={ADMIN_NAV}>
        {children}
      </DashboardShell>
    </AuthGuard>
  );
}
