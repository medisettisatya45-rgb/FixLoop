import React from "react";
import { Check, Circle, XCircle } from "lucide-react";
import { REPAIR_STEPS, formatDateTime } from "@/lib/api";
import type { StatusHistoryItem } from "@/lib/types";

interface RepairTimelineProps {
  currentStatus: string;
  history?: StatusHistoryItem[];
}

export function RepairTimeline({ currentStatus, history = [] }: RepairTimelineProps) {
  if (currentStatus === "cancelled") {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center gap-3 text-rose-800">
        <XCircle className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold text-sm">Repair Request Cancelled</p>
          <p className="text-xs text-rose-700 mt-0.5">
            This request is no longer active. You can submit a new repair request anytime.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = REPAIR_STEPS.findIndex((s) => s.key === currentStatus);
  const historyMap = new Map<string, StatusHistoryItem>();
  history.forEach((h) => historyMap.set(h.status, h));

  return (
    <div className="w-full">
      {/* Desktop horizontal stepper */}
      <div className="hidden md:grid grid-cols-6 gap-2 relative">
        {REPAIR_STEPS.map((step, idx) => {
          const completed = idx < currentIndex || currentStatus === "payment_completed";
          const active = idx === currentIndex && currentStatus !== "payment_completed";
          const entry = historyMap.get(step.key);
          return (
            <div key={step.key} className="flex flex-col items-center text-center relative">
              {idx > 0 && (
                <div
                  className={`absolute top-4 -left-1/2 w-full h-0.5 -z-0 ${
                    idx <= currentIndex ? "bg-blue-700" : "bg-slate-200"
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                  completed
                    ? "bg-blue-700 border-blue-700 text-white"
                    : active
                    ? "bg-white border-blue-700 text-blue-700 ring-4 ring-blue-100"
                    : "bg-white border-slate-300 text-slate-400"
                }`}
              >
                {completed ? (
                  <Check className="h-4 w-4" />
                ) : active ? (
                  <Circle className="h-3 w-3 fill-blue-700" />
                ) : (
                  <span className="text-xs font-semibold">{idx + 1}</span>
                )}
              </div>
              <p
                className={`mt-2.5 text-xs font-semibold leading-tight ${
                  completed || active ? "text-slate-900" : "text-slate-400"
                }`}
              >
                {step.label}
              </p>
              {entry && (
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatDateTime(entry.created_at)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile vertical stepper */}
      <div className="md:hidden space-y-4">
        {REPAIR_STEPS.map((step, idx) => {
          const completed = idx < currentIndex || currentStatus === "payment_completed";
          const active = idx === currentIndex && currentStatus !== "payment_completed";
          const entry = historyMap.get(step.key);
          return (
            <div key={step.key} className="flex items-start gap-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center border-2 shrink-0 ${
                  completed
                    ? "bg-blue-700 border-blue-700 text-white"
                    : active
                    ? "bg-white border-blue-700 text-blue-700 ring-4 ring-blue-100"
                    : "bg-white border-slate-300 text-slate-400"
                }`}
              >
                {completed ? <Check className="h-3.5 w-3.5" /> : <span className="text-xs">{idx + 1}</span>}
              </div>
              <div>
                <p className={`text-sm font-semibold ${completed || active ? "text-slate-900" : "text-slate-400"}`}>
                  {step.label}
                </p>
                {entry && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {entry.note} • {formatDateTime(entry.created_at)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
