"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { apiRequest, formatINRPrecise } from "@/lib/api";
import type { AdminDashboard, PaymentItem, RepairRequest } from "@/lib/types";

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<AdminDashboard>("/api/admin/dashboard"),
      apiRequest<RepairRequest[]>("/api/admin/repairs"),
      apiRequest<PaymentItem[]>("/api/admin/payments"),
    ]).then(([d, r, p]) => {
      setDashboard(d);
      setRepairs(r);
      setPayments(p);
    });
  }, []);

  const exportRepairs = () => {
    const rows = [
      ["Repair ID", "Device Category", "Brand", "Model", "Customer", "Technician", "Status", "Final Cost"],
      ...repairs.map((r) => [
        r.repair_code,
        r.device_category,
        r.device_brand,
        r.device_model,
        r.customer_name,
        r.technician_name || "Unassigned",
        r.status,
        String(r.final_cost ?? ""),
      ]),
    ];
    downloadCsv("fixloop-repairs-report.csv", rows);
  };

  const exportPayments = () => {
    const rows = [
      ["Invoice", "Repair ID", "Customer", "Repair Amount", "Service Charge", "Tax", "Total", "Status"],
      ...payments.map((p) => [
        p.invoice_number,
        p.repair_code,
        p.customer_name,
        String(p.repair_amount),
        String(p.service_charge),
        String(p.tax_amount),
        String(p.total_amount),
        p.status,
      ]),
    ];
    downloadCsv("fixloop-payments-report.csv", rows);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Reports & Export</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Generate CSV reports for repairs, revenue, and estimated e-waste reduction.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Revenue Settled
          </p>
          <p className="text-3xl font-bold text-blue-700 mt-2">
            {dashboard ? formatINRPrecise(dashboard.total_revenue) : "—"}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Estimated E-Waste Saved
          </p>
          <p className="text-3xl font-bold text-slate-950 mt-2">
            {dashboard ? `${dashboard.estimated_ewaste_saved_kg} kg` : "—"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Based on category weights of completed repairs.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Completion Rate
          </p>
          <p className="text-3xl font-bold text-slate-950 mt-2">
            {dashboard && dashboard.total_repairs > 0
              ? `${Math.round((dashboard.completed_repairs / dashboard.total_repairs) * 100)}%`
              : "0%"}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-950">Repair Requests CSV</h2>
          <p className="text-xs text-slate-600">
            Exports {repairs.length} repair request(s) with device info, technician, status, and cost.
          </p>
          <button
            type="button"
            onClick={exportRepairs}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            <Download className="h-4 w-4" /> Download Repairs Report
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-950">Payments & Revenue CSV</h2>
          <p className="text-xs text-slate-600">
            Exports {payments.length} payment record(s) with GST breakdown and verification status.
          </p>
          <button
            type="button"
            onClick={exportPayments}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Download className="h-4 w-4" /> Download Payments Report
          </button>
        </div>
      </div>
    </div>
  );
}
