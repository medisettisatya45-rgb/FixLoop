"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Inbox,
  Wallet,
} from "lucide-react";
import { apiRequest, formatDate, formatINR } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { PaymentItem, RepairRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function TechnicianDashboardPage() {
  const { user } = useAuth();
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<RepairRequest[]>("/api/repairs?scope=all"),
      apiRequest<PaymentItem[]>("/api/payments"),
    ])
      .then(([r, p]) => {
        setRepairs(r);
        setPayments(p);
      })
      .finally(() => setLoading(false));
  }, []);

  const tp = user?.technician_profile;
  const available = repairs.filter(
    (r) => !r.assigned_technician_id && ["request_received", "diagnosis_completed"].includes(r.status)
  );
  const assigned = repairs.filter((r) => r.assigned_technician_id === tp?.id);
  const activeJobs = assigned.filter((r) =>
    ["technician_assigned", "repair_in_progress"].includes(r.status)
  );
  const completedJobs = assigned.filter((r) =>
    ["repair_completed", "payment_completed"].includes(r.status)
  );
  const totalEarnings = payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + Number(p.repair_amount), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {tp?.specialization} • {tp?.technician_code} •{" "}
            {tp?.is_verified ? "Verified Profile" : "Pending Admin Verification"}
          </p>
        </div>
        <Link
          href="/technician/requests"
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          View Available Requests ({available.length})
        </Link>
      </div>

      {tp && !tp.is_verified && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Your technician profile is currently <strong>pending admin verification</strong>.
            You can browse the dashboard, and once approved you will show as verified to customers.
          </span>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: "New Repair Requests", value: available.length, icon: Inbox },
          { label: "Active Jobs", value: activeJobs.length, icon: Briefcase },
          { label: "Completed Jobs", value: completedJobs.length, icon: CheckCircle2 },
          { label: "Total Earnings", value: formatINR(totalEarnings), icon: Wallet },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-950 mt-2">
                  {loading ? "—" : card.value}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">My Active & Recent Jobs</h2>
          <Link
            href="/technician/jobs"
            className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
          >
            Manage all jobs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {assigned.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No jobs assigned yet. Accept an available repair request to get started.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Device</th>
                  <th className="text-left px-6 py-3 font-semibold">Customer</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-left px-6 py-3 font-semibold">Final Cost</th>
                  <th className="text-right px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assigned.slice(0, 6).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">{r.repair_code}</td>
                    <td className="px-6 py-4">
                      {r.device_brand} {r.device_model}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{r.customer_name}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-6 py-4 font-semibold text-blue-700">
                      {r.final_cost != null ? formatINR(r.final_cost) : "Pending"}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-500">
                      {formatDate(r.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
