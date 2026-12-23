"use client";

import React, { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { apiRequest, formatDateTime, formatINRPrecise } from "@/lib/api";
import type { PaymentItem } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function TechnicianEarningsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<PaymentItem[]>("/api/payments")
      .then(setPayments)
      .finally(() => setLoading(false));
  }, []);

  const paid = payments.filter((p) => p.status === "paid");
  const totalEarned = paid.reduce((acc, p) => acc + Number(p.repair_amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Earnings & Payout History</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Track confirmed repair payouts across completed jobs.
        </p>
      </div>

      <div className="bg-slate-950 text-white rounded-2xl p-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
            Total Confirmed Earnings
          </p>
          <p className="text-3xl font-bold mt-1">{formatINRPrecise(totalEarned)}</p>
          <p className="text-xs text-slate-400 mt-1">{paid.length} settled repair invoice(s)</p>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-700/40 text-blue-200 flex items-center justify-center">
          <Wallet className="h-6 w-6" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-950">Job Payment Ledger</h2>
        </div>
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading…</p>
        ) : payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No earnings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Invoice</th>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Customer</th>
                  <th className="text-left px-6 py-3 font-semibold">Repair Payout</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-right px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">{p.invoice_number}</td>
                    <td className="px-6 py-4 text-slate-600">{p.repair_code}</td>
                    <td className="px-6 py-4 text-slate-600">{p.customer_name}</td>
                    <td className="px-6 py-4 font-bold text-blue-700">
                      {formatINRPrecise(p.repair_amount)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-right text-slate-500">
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
