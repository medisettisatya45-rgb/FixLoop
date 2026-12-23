"use client";

import React from "react";
import { Printer, X } from "lucide-react";
import { formatDateTime, formatINRPrecise } from "@/lib/api";
import type { PaymentItem } from "@/lib/types";
import { Logo } from "./Logo";
import { StatusBadge } from "./StatusBadge";

interface InvoiceModalProps {
  payment: PaymentItem | null;
  onClose: () => void;
}

export function InvoiceModal({ payment, onClose }: InvoiceModalProps) {
  if (!payment) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden print:shadow-none print:border-0">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 print:hidden">
          <h3 className="text-base font-bold text-slate-900">
            Repair Invoice — {payment.invoice_number}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close invoice"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <Logo />
              <p className="text-xs text-slate-500 mt-3">
                FixLoop Technologies • Indiranagar, Bengaluru 560038
                <br />
                support@fixloop.in
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tax Invoice
              </p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">
                {payment.invoice_number}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Repair ID: <span className="font-semibold text-slate-800">{payment.repair_code}</span>
              </p>
              <div className="mt-2">
                <StatusBadge status={payment.status} />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Billed To
              </p>
              <p className="font-semibold text-slate-900">{payment.customer_name}</p>
              <p className="text-slate-600">{payment.customer_email}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Service Summary
              </p>
              <p className="font-semibold text-slate-900">{payment.device_summary}</p>
              <p className="text-slate-600">
                Technician: {payment.technician_name || "Assigned Specialist"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Paid On: {formatDateTime(payment.paid_at || payment.created_at)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-700">
                    Description
                  </th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-700">
                    Amount (INR)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 text-slate-700">
                    Confirmed Device Repair & Parts ({payment.device_summary})
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatINRPrecise(payment.repair_amount)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">
                    Platform Inspection & Visit Service Charge
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatINRPrecise(payment.service_charge)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">GST (18%)</td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">
                    {formatINRPrecise(payment.tax_amount)}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-900 text-white">
                <tr>
                  <td className="px-4 py-3.5 font-semibold">Total Payable</td>
                  <td className="px-4 py-3.5 text-right text-base font-bold">
                    {formatINRPrecise(payment.total_amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="text-xs text-slate-500 flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
            <span>
              Order ID: <code>{payment.razorpay_order_id || "—"}</code>
            </span>
            <span>
              Payment Ref: <code>{payment.razorpay_payment_id || "—"}</code>
            </span>
            <span>
              Mode: {payment.payment_mode === "razorpay" ? "Razorpay Live/Test" : "Razorpay Demo Mode"}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Note: FixLoop never stores card numbers, CVV, or banking credentials. This invoice is
            computer-generated and digitally verified via server-side HMAC-SHA256 signature.
          </p>
        </div>
      </div>
    </div>
  );
}
