"use client";

import React from "react";
import {
  BrainCircuit,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Route,
  Settings,
  UserCircle,
} from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";

const CUSTOMER_NAV: NavItem[] = [
  { href: "/customer", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customer/book", label: "Book a Repair", icon: PlusCircle },
  { href: "/customer/requests", label: "My Repair Requests", icon: ClipboardList },
  { href: "/customer/diagnosis", label: "AI Diagnosis", icon: BrainCircuit },
  { href: "/customer/technicians", label: "Find Technicians", icon: MapPin },
  { href: "/customer/track", label: "Track Repair", icon: Route },
  { href: "/customer/payments", label: "Payments", icon: CreditCard },
  { href: "/customer/profile", label: "Profile", icon: UserCircle },
  { href: "/customer/settings", label: "Settings", icon: Settings },
];

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard allowedRole="customer">
      <DashboardShell portalTitle="Customer Portal" navItems={CUSTOMER_NAV}>
        {children}
      </DashboardShell>
    </AuthGuard>
  );
}
