"use client";

import React from "react";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  UserCircle,
  Wallet,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";

const TECH_NAV: NavItem[] = [
  { href: "/technician", label: "Dashboard", icon: LayoutDashboard },
  { href: "/technician/requests", label: "Available Requests", icon: Inbox },
  { href: "/technician/jobs", label: "My Jobs", icon: Briefcase },
  { href: "/technician/jobs?tab=accepted", label: "Accepted Jobs", icon: ClipboardList },
  { href: "/technician/jobs?tab=completed", label: "Completed Jobs", icon: CheckCircle2 },
  { href: "/technician/earnings", label: "Earnings", icon: Wallet },
  { href: "/technician/schedule", label: "Schedule", icon: Calendar },
  { href: "/technician/profile", label: "Profile", icon: UserCircle },
];

export default function TechnicianLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRole="technician">
      <DashboardShell portalTitle="Technician Portal" navItems={TECH_NAV}>
        {children}
      </DashboardShell>
    </AuthGuard>
  );
}
