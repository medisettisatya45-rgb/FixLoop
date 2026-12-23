"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { apiRequest, formatDate, formatDateTime, formatINR } from "@/lib/api";
import type { RepairRequest } from "@/lib/types";
import { RepairTimeline } from "@/components/RepairTimeline";
import { StatusBadge } from "@/components/StatusBadge";

function TrackRepairInner() {
  const params = useSearchParams();
  const initialId = params.get("id") || "";
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [searchCode, setSearchCode] = useState(initialId);
  const [active, setActive] = useState<RepairRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<RepairRequest[]>("/api/repairs")
      .then((list) => {
        setRepairs(list);
        if (initialId) {
          const match = list.find(
            (r) => r.repair_code.toLowerCase() === initialId.toLowerCase()
          );
          setActive(match || list[0] || null);
        } else {
          setActive(list[0] || null);
        }
      })
      .finally(() => setLoading(false));
  }, [initialId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const match = repairs.find(
      (r) => r.repair_code.toLowerCase() === searchCode.trim().toLowerCase()
    );
    if (match) setActive(match);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Track Repair</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor every step from request submission through completed payment.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Enter Repair ID (e.g. FXL-2026-1001A1)"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          Find Repair
        </button>
      </form>

      {repairs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {repairs.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setActive(r);
                setSearchCode(r.repair_code);
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                active?.id === r.id
                  ? "bg-slate-950 border-slate-950 text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:border-blue-600"
              }`}
            >
              {r.repair_code} • {r.device_brand}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading tracking data…</div>
      ) : !active ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="font-semibold text-slate-900">No repair request to track</p>
          <Link
            href="/customer/book"
            className="inline-flex px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold"
          >
            Book a Repair
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Repair ID
                </p>
                <h2 className="text-2xl font-bold text-slate-950">{active.repair_code}</h2>
                <p className="text-sm text-slate-600 mt-1">
                  {active.device_brand} {active.device_model} ({active.device_category})
                </p>
              </div>
              <StatusBadge status={active.status} />
            </div>

            <RepairTimeline currentStatus={active.status} history={active.status_history} />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 text-sm">
              <h3 className="font-bold text-slate-950">Repair & Cost Details</h3>
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Date</span>
                <span className="font-medium text-slate-900">{formatDate(active.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated Cost</span>
                <span className="font-medium text-slate-900">
                  {active.estimated_cost_min != null
                    ? `${formatINR(active.estimated_cost_min)} – ${formatINR(active.estimated_cost_max)}`
                    : "Pending diagnosis"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Final Confirmed Cost</span>
                <span className="font-bold text-blue-700">
                  {active.final_cost != null ? formatINR(active.final_cost) : "Awaiting confirmation"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Technician</span>
                <span className="font-medium text-slate-900">
                  {active.technician_name
                    ? `${active.technician_name} (${active.technician_code})`
                    : "Not assigned yet"}
                </span>
              </div>
              {active.technician_phone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Technician Contact</span>
                  <a href={`tel:${active.technician_phone}`} className="font-semibold text-blue-700 hover:underline">
                    {active.technician_phone}
                  </a>
                </div>
              )}
              {active.status === "repair_completed" && !active.has_paid_payment && (
                <Link
                  href={`/customer/payments?repairId=${active.id}`}
                  className="mt-3 block w-full text-center py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
                >
                  Proceed to Payment
                </Link>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="font-bold text-slate-950">Repair History Log</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {active.status_history.length === 0 ? (
                  <p className="text-xs text-slate-500">No updates logged yet.</p>
                ) : (
                  [...active.status_history].reverse().map((h) => (
                    <div key={h.id} className="border-l-2 border-blue-600 pl-3 py-0.5">
                      <p className="text-xs font-semibold text-slate-900">
                        {h.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </p>
                      {h.note && <p className="text-xs text-slate-600 mt-0.5">{h.note}</p>}
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatDateTime(h.created_at)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackRepairPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading…</div>}>
      <TrackRepairInner />
    </Suspense>
  );
}
