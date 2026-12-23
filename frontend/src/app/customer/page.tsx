"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  MapPin,
  PlusCircle,
  Wrench,
} from "lucide-react";
import { apiRequest, formatDate, formatINR } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { PaymentItem, RepairRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<RepairRequest[]>("/api/repairs"),
      apiRequest<PaymentItem[]>("/api/payments"),
    ])
      .then(([r, p]) => {
        setRepairs(r);
        setPayments(p);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalRequests = repairs.length;
  const activeRepairs = repairs.filter((r) =>
    ["request_received", "diagnosis_completed", "technician_assigned", "repair_in_progress"].includes(
      r.status
    )
  ).length;
  const completedRepairs = repairs.filter((r) =>
    ["repair_completed", "payment_completed"].includes(r.status)
  ).length;
  const totalPayments = payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + Number(p.total_amount), 0);

  const cards = [
    { label: "Total Repair Requests", value: totalRequests, icon: ClipboardList },
    { label: "Active Repairs", value: activeRepairs, icon: Wrench },
    { label: "Completed Repairs", value: completedRepairs, icon: CheckCircle2 },
    { label: "Total Payments", value: formatINR(totalPayments), icon: CreditCard },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">
            Welcome back, {user?.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your active device repairs, diagnoses, and invoices in one place.
          </p>
        </div>
        <Link
          href="/customer/book"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          Book a Repair
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold text-slate-950 mt-2">
                  {loading ? "—" : c.value}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4">
        <Link
          href="/customer/diagnosis"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-600 transition-colors flex items-center gap-4"
        >
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">AI Fault Diagnosis</p>
            <p className="text-xs text-slate-500 mt-0.5">Upload a photo for a quick estimate</p>
          </div>
        </Link>
        <Link
          href="/customer/technicians"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-600 transition-colors flex items-center gap-4"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Find Nearby Technicians</p>
            <p className="text-xs text-slate-500 mt-0.5">Explore verified specialists on map</p>
          </div>
        </Link>
        <Link
          href="/customer/payments"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-600 transition-colors flex items-center gap-4"
        >
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Payments & Invoices</p>
            <p className="text-xs text-slate-500 mt-0.5">Pay completed repairs securely</p>
          </div>
        </Link>
      </div>

      {/* Recent Repair Requests */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">Recent Repair Requests</h2>
          <Link
            href="/customer/requests"
            className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading repair requests…</div>
        ) : repairs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="font-semibold text-slate-900">No repair requests yet</p>
            <p className="text-sm text-slate-500">
              Submit your first device to get a preliminary estimate and book a technician.
            </p>
            <Link
              href="/customer/book"
              className="inline-flex px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold"
            >
              Book a Repair
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Device</th>
                  <th className="text-left px-6 py-3 font-semibold">Technician</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-left px-6 py-3 font-semibold">Date</th>
                  <th className="text-right px-6 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repairs.slice(0, 5).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                      {r.repair_code}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">
                        {r.device_brand} {r.device_model}
                      </p>
                      <p className="text-xs text-slate-500">{r.device_category}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {r.technician_name || "Unassigned"}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                      {formatDate(r.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Link
                        href={`/customer/track?id=${r.repair_code}`}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Track
                      </Link>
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
