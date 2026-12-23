"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Cpu,
  CreditCard,
  Users,
  Wrench,
} from "lucide-react";
import { REPAIR_STATUS_LABELS, apiRequest, formatDateTime, formatINRPrecise } from "@/lib/api";
import type { AdminDashboard } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AdminDashboard>("/api/admin/dashboard")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-10 text-sm text-slate-500">Loading admin metrics…</div>;
  }

  if (!data) {
    return <div className="p-10 text-sm text-rose-700">Failed to load admin dashboard.</div>;
  }

  const statCards = [
    { label: "Total Customers", value: data.total_customers, icon: Users },
    {
      label: "Registered Technicians",
      value: `${data.registered_technicians} (${data.pending_technicians} pending)`,
      icon: Wrench,
    },
    { label: "Total Repair Requests", value: data.total_repairs, icon: ClipboardList },
    { label: "Active Repairs", value: data.active_repairs, icon: Wrench },
    { label: "Completed Repairs", value: data.completed_repairs, icon: CheckCircle2 },
    { label: "Total Revenue", value: formatINRPrecise(data.total_revenue), icon: CreditCard },
  ];

  const maxCat = Math.max(1, ...Object.values(data.category_breakdown));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Admin Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor platform activity, technician approvals, repairs, and verified revenue.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-950 text-white px-4 py-2.5 text-xs font-semibold">
          <Cpu className="h-4 w-4 text-blue-300" />
          Estimated E-Waste Prevented: {data.estimated_ewaste_saved_kg} kg
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold text-slate-950 mt-2">{c.value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-950">Repairs by Device Category</h2>
          <div className="space-y-3">
            {Object.entries(data.category_breakdown).map(([cat, count]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-700">{cat}</span>
                  <span className="text-slate-900">{count}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700"
                    style={{ width: `${(count / maxCat) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-950">Repairs by Status</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {Object.entries(data.status_breakdown).map(([st, count]) => (
              <div
                key={st}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200"
              >
                <span className="text-xs font-medium text-slate-700">
                  {REPAIR_STATUS_LABELS[st] || st}
                </span>
                <span className="text-sm font-bold text-blue-700">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">Recent Platform Activity</h2>
          <Link href="/admin/repairs" className="text-xs font-semibold text-blue-700 hover:underline">
            Manage all repairs
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {data.recent_activity.map((act) => (
            <div key={act.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <span className="font-bold text-slate-900">{act.repair_code}</span>
                <span className="text-slate-600 ml-2 text-xs">{act.note}</span>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={act.status} />
                <span className="text-xs text-slate-400">{formatDateTime(act.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
