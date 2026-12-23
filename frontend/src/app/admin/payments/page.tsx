"use client";

import React, { useEffect, useState } from "react";
import { apiRequest, formatDateTime, formatINRPrecise } from "@/lib/api";
import type { PaymentItem } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<PaymentItem[]>("/api/admin/payments")
      .then(setPayments)
      .finally(() => setLoading(false));
  }, []);

  const totalPaid = payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + Number(p.total_amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Payment Records</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Verified invoices and Razorpay transaction logs.
          </p>
        </div>
        <div className="rounded-xl bg-slate-950 text-white px-4 py-2.5 text-sm font-bold">
          Settled Revenue: {formatINRPrecise(totalPaid)}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading payments…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Invoice</th>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Customer</th>
                  <th className="text-left px-6 py-3 font-semibold">Amount</th>
                  <th className="text-left px-6 py-3 font-semibold">Mode</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-right px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-bold text-slate-900">{p.invoice_number}</td>
                    <td className="px-6 py-4 text-slate-600">{p.repair_code}</td>
                    <td className="px-6 py-4 text-slate-700">{p.customer_name}</td>
                    <td className="px-6 py-4 font-bold text-blue-700">
                      {formatINRPrecise(p.total_amount)}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">{p.payment_mode}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(p.paid_at || p.created_at)}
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
