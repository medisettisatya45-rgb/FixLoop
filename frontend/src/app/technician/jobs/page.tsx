"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Phone, Save } from "lucide-react";
import { apiRequest, formatDate, formatINR, mediaUrl } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { RepairRequest, RepairStatus } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

function TechnicianJobsInner() {
  const params = useSearchParams();
  const initialTab = params.get("tab") || "all";
  const { showToast } = useToast();

  const [tab, setTab] = useState(initialTab);
  const [jobs, setJobs] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [finalCost, setFinalCost] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [nextStatus, setNextStatus] = useState<RepairStatus>("repair_in_progress");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTab(params.get("tab") || "all");
  }, [params]);

  const load = () => {
    setLoading(true);
    apiRequest<RepairRequest[]>("/api/repairs?scope=assigned")
      .then(setJobs)
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = jobs.filter((j) => {
    if (tab === "accepted") return ["technician_assigned", "repair_in_progress"].includes(j.status);
    if (tab === "completed") return ["repair_completed", "payment_completed"].includes(j.status);
    return true;
  });

  const openEditor = (j: RepairRequest) => {
    setEditingId(j.id);
    setFinalCost(j.final_cost != null ? String(j.final_cost) : String(j.estimated_cost_min || ""));
    setNotes(j.technician_notes || "");
    setNextStatus(
      j.status === "technician_assigned"
        ? "repair_in_progress"
        : j.status === "repair_in_progress"
        ? "repair_completed"
        : j.status
    );
  };

  const saveUpdate = async (repairId: number) => {
    setSaving(true);
    try {
      await apiRequest(`/api/repairs/${repairId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          final_cost: finalCost ? Number(finalCost) : undefined,
          technician_notes: notes.trim() || undefined,
          note: notes.trim() || undefined,
        }),
      });
      showToast("Job status and confirmed cost updated.", "success");
      setEditingId(null);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">My Jobs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Update repair progress, add diagnostic notes, and set the final confirmed cost.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: "all", label: "All Jobs" },
            { id: "accepted", label: "Accepted / Active" },
            { id: "completed", label: "Completed" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id ? "bg-blue-700 text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading jobs…</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No jobs match this view.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((j) => (
            <div
              key={j.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-950">{j.repair_code}</span>
                    <StatusBadge status={j.status} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {j.device_brand} {j.device_model} ({j.device_category})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customer: <strong>{j.customer_name}</strong> • {j.customer_location} •{" "}
                    {formatDate(j.created_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Final Cost</p>
                  <p className="text-base font-bold text-blue-700">
                    {j.final_cost != null ? formatINR(j.final_cost) : "Not confirmed"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700">{j.problem_description}</p>

              {j.images.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {j.images.map((img) => (
                    <a
                      key={img.id}
                      href={mediaUrl(img.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mediaUrl(img.file_url)} alt={img.file_name} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}

              {editingId === j.id ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Update Repair Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as RepairStatus)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="technician_assigned">Technician Assigned</option>
                        <option value="repair_in_progress">Repair In Progress</option>
                        <option value="repair_completed">Repair Completed</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Final Confirmed Repair Cost (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={finalCost}
                        onChange={(e) => setFinalCost(e.target.value)}
                        placeholder="e.g. 2400"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Technician Notes (visible to customer)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Diagnostic summary, replaced component details…"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveUpdate(j.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                    >
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                      Save Status & Cost
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-3 text-xs">
                    {j.customer_phone && (
                      <a
                        href={`tel:${j.customer_phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call Customer ({j.customer_phone})
                      </a>
                    )}
                  </div>
                  {j.status !== "payment_completed" && (
                    <button
                      type="button"
                      onClick={() => openEditor(j)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      Update Status / Set Final Cost
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TechnicianJobsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading jobs…</div>}>
      <TechnicianJobsInner />
    </Suspense>
  );
}
