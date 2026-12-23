"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, FileText, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { apiRequest, formatDateTime, formatINRPrecise } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { PaymentItem, PaymentOrder, RepairRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { InvoiceModal } from "@/components/InvoiceModal";

function CustomerPaymentsInner() {
  const params = useSearchParams();
  const focusRepairId = params.get("repairId");
  const { showToast } = useToast();

  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [initiating, setInitiating] = useState<number | null>(null);
  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [paymentResult, setPaymentResult] = useState<{
    kind: "success" | "failure";
    payment?: PaymentItem;
    message: string;
  } | null>(null);
  const [invoicePayment, setInvoicePayment] = useState<PaymentItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([
        apiRequest<RepairRequest[]>("/api/repairs"),
        apiRequest<PaymentItem[]>("/api/payments"),
      ]);
      setRepairs(r);
      setPayments(p);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load payments", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const payableRepairs = repairs.filter(
    (r) =>
      !r.has_paid_payment &&
      ["repair_completed", "repair_in_progress", "technician_assigned"].includes(r.status)
  );

  const startCheckout = async (repairId: number) => {
    setInitiating(repairId);
    setPaymentResult(null);
    try {
      const order = await apiRequest<PaymentOrder>("/api/payments/create-order", {
        method: "POST",
        body: JSON.stringify({ repair_request_id: repairId }),
      });
      setActiveOrder(order);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not initiate payment order.", "error");
    } finally {
      setInitiating(null);
    }
  };

  useEffect(() => {
    if (focusRepairId && repairs.length > 0 && !activeOrder) {
      const target = repairs.find((r) => String(r.id) === focusRepairId && !r.has_paid_payment);
      if (target) startCheckout(target.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRepairId, repairs.length]);

  const completeDemoPayment = async (simulateFailure: boolean) => {
    if (!activeOrder) return;
    setVerifying(true);
    try {
      const res = await apiRequest<PaymentItem>("/api/payments/verify", {
        method: "POST",
        body: JSON.stringify({
          payment_record_id: activeOrder.payment_record_id,
          razorpay_order_id: activeOrder.order_id,
          razorpay_payment_id: activeOrder.demo_payment_id || "pay_demo_cancelled",
          razorpay_signature: activeOrder.demo_signature || "invalid",
          simulate_failure: simulateFailure,
          failure_reason: simulateFailure ? "Payment cancelled by customer in demo checkout." : undefined,
        }),
      });
      setActiveOrder(null);
      if (simulateFailure) {
        setPaymentResult({
          kind: "failure",
          payment: res,
          message: "Payment failed or was cancelled. You can retry anytime.",
        });
        showToast("Payment marked as failed.", "error");
      } else {
        setPaymentResult({
          kind: "success",
          payment: res,
          message: `Payment of ${formatINRPrecise(res.total_amount)} verified via server-side HMAC-SHA256.`,
        });
        showToast("Payment verified and confirmed!", "success");
      }
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Verification error", "error");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Payments & Invoices</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View cost breakdowns, complete Razorpay-verified payments, and download invoices.
        </p>
      </div>

      {/* Payment Result Banner */}
      {paymentResult && (
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            paymentResult.kind === "success"
              ? "bg-blue-50 border-blue-200 text-slate-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-3">
            {paymentResult.kind === "success" ? (
              <CheckCircle2 className="h-6 w-6 text-blue-700 shrink-0" />
            ) : (
              <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
            )}
            <div>
              <p className="font-bold">
                {paymentResult.kind === "success" ? "Payment Successful" : "Payment Failed"}
              </p>
              <p className="text-xs mt-0.5">{paymentResult.message}</p>
            </div>
          </div>
          {paymentResult.payment?.status === "paid" && (
            <button
              type="button"
              onClick={() => setInvoicePayment(paymentResult.payment!)}
              className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              View Invoice
            </button>
          )}
        </div>
      )}

      {/* Pending / Payable Repairs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">Pending Repair Payments</h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-blue-700" />
            No card / CVV stored on FixLoop
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading…</div>
        ) : payableRepairs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No pending repair invoices right now.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {payableRepairs.map((r) => {
              const repairAmt = r.final_cost ?? r.estimated_cost_min ?? 1200;
              const visit = r.service_charge ?? 249;
              const tax = (repairAmt + visit) * 0.18;
              const total = repairAmt + visit + tax;
              return (
                <div
                  key={r.id}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-950">{r.repair_code}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-sm text-slate-700">
                      {r.device_brand} {r.device_model} •{" "}
                      {r.technician_name || "Assigned Technician"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Repair: {formatINRPrecise(repairAmt)} + Service Charge:{" "}
                      {formatINRPrecise(visit)} + GST (18%): {formatINRPrecise(tax)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Total Payable</p>
                      <p className="text-lg font-bold text-blue-700">
                        {formatINRPrecise(total)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={initiating === r.id}
                      onClick={() => startCheckout(r.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60 shrink-0"
                    >
                      {initiating === r.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      Pay Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-950">Transaction History</h2>
        </div>
        {payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No payment records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Invoice</th>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Amount</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-left px-6 py-3 font-semibold">Date</th>
                  <th className="text-right px-6 py-3 font-semibold">Invoice PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                      {p.invoice_number}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{p.repair_code}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {formatINRPrecise(p.total_amount)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                      {formatDateTime(p.paid_at || p.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoicePayment(p)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        <FileText className="h-3.5 w-3.5" /> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                {activeOrder.mode === "razorpay"
                  ? "Razorpay Secure Checkout"
                  : "Razorpay Test / Demo Mode"}
              </p>
              <h3 className="text-xl font-bold text-slate-950 mt-0.5">
                {activeOrder.invoice_number}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Order ID: <code>{activeOrder.order_id}</code>
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Confirmed Repair Amount</span>
                <span className="font-medium">{formatINRPrecise(activeOrder.repair_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Service / Visit Charge</span>
                <span className="font-medium">{formatINRPrecise(activeOrder.service_charge)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">GST (18%)</span>
                <span className="font-medium">{formatINRPrecise(activeOrder.tax_amount)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold text-slate-950">
                <span>Total Amount</span>
                <span className="text-blue-700">{formatINRPrecise(activeOrder.total_amount)}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              This demo mirrors server-side Razorpay order creation and HMAC-SHA256
              signature verification. Configure <code>RAZORPAY_KEY_ID</code> and{" "}
              <code>RAZORPAY_KEY_SECRET</code> in <code>backend/.env</code> for live checkout.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={verifying}
                onClick={() => completeDemoPayment(false)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
                Complete Verified Payment
              </button>
              <button
                type="button"
                disabled={verifying}
                onClick={() => completeDemoPayment(true)}
                className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
              >
                Simulate Payment Failure
              </button>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel & Close
              </button>
            </div>
          </div>
        </div>
      )}

      <InvoiceModal payment={invoicePayment} onClose={() => setInvoicePayment(null)} />
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading payments…</div>}>
      <CustomerPaymentsInner />
    </Suspense>
  );
}
