"use client";

import React, { useEffect, useState } from "react";
import { Check, MapPin, Phone, X } from "lucide-react";
import { apiRequest, formatDate, formatINR, mediaUrl } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { RepairRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function TechnicianRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<RepairRequest[]>("/api/repairs?scope=available")
      .then(setRequests)
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acceptRequest = async (id: number) => {
    try {
      await apiRequest(`/api/repairs/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "technician_assigned",
          note: "Accepted by technician from available requests queue.",
        }),
      });
      showToast("Repair request accepted! Check My Jobs to manage progress.", "success");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not accept request.", "error");
    }
  };

  const visible = requests.filter((r) => !dismissed.includes(r.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Available Repair Requests</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review device photos, preliminary AI assessments, and customer locations before accepting.
        </p>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading queue…</div>
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No open unassigned repair requests right now.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-950">{r.repair_code}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {r.device_brand} {r.device_model} ({r.device_category})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {r.customer_location} • Posted{" "}
                    {formatDate(r.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Estimated Cost</p>
                  <p className="text-base font-bold text-blue-700">
                    {r.estimated_cost_min != null
                      ? `${formatINR(r.estimated_cost_min)} – ${formatINR(r.estimated_cost_max)}`
                      : "TBD"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700">{r.problem_description}</p>

              {r.images.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto">
                  {r.images.map((img) => (
                    <a
                      key={img.id}
                      href={mediaUrl(img.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={mediaUrl(img.file_url)}
                        alt={img.file_name}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}

              {r.latest_diagnosis && (
                <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 text-xs text-slate-800 space-y-1">
                  <p className="font-bold text-blue-900">
                    Preliminary AI Diagnosis: {r.latest_diagnosis.detected_issue}
                  </p>
                  <p className="text-slate-600">{r.latest_diagnosis.explanation}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="text-xs text-slate-600 flex items-center gap-3">
                  <span>
                    Customer: <strong className="text-slate-900">{r.customer_name}</strong>
                  </span>
                  {r.customer_phone && (
                    <a
                      href={`tel:${r.customer_phone}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                    >
                      <Phone className="h-3 w-3" /> {r.customer_phone}
                    </a>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDismissed((prev) => [...prev, r.id])}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" /> Skip / Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => acceptRequest(r.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept Request
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
