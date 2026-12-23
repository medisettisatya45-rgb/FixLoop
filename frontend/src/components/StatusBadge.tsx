import React from "react";
import { REPAIR_STATUS_LABELS } from "@/lib/api";

// Strictly NO green color themes — uses royal blue, navy, slate, amber, and rose only.
const STATUS_STYLES: Record<string, string> = {
  request_received: "bg-slate-100 text-slate-700 border-slate-200",
  diagnosis_completed: "bg-indigo-50 text-indigo-800 border-indigo-200",
  technician_assigned: "bg-blue-50 text-blue-800 border-blue-200",
  repair_in_progress: "bg-sky-50 text-sky-900 border-sky-200",
  repair_completed: "bg-blue-700 text-white border-blue-700",
  payment_completed: "bg-slate-900 text-white border-slate-900",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-blue-50 text-blue-800 border-blue-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  suspended: "bg-rose-50 text-rose-800 border-rose-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
  completed: "bg-slate-900 text-white border-slate-900",
  paid: "bg-blue-700 text-white border-blue-700",
  created: "bg-slate-100 text-slate-700 border-slate-200",
  failed: "bg-rose-50 text-rose-800 border-rose-200",
  open: "bg-amber-50 text-amber-800 border-amber-200",
  in_review: "bg-indigo-50 text-indigo-800 border-indigo-200",
  resolved: "bg-slate-900 text-white border-slate-900",
};

const EXTRA_LABELS: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  confirmed: "Confirmed",
  suspended: "Suspended",
  rejected: "Rejected",
  completed: "Completed",
  paid: "Paid",
  created: "Initiated",
  failed: "Failed",
  open: "Open",
  in_review: "In Review",
  resolved: "Resolved",
};

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const label =
    REPAIR_STATUS_LABELS[status] ||
    EXTRA_LABELS[status] ||
    status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
