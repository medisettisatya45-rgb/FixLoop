"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { apiRequest, formatINR } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { TechnicianCard } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminTechniciansPage() {
  const { showToast } = useToast();
  const [techs, setTechs] = useState<TechnicianCard[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<TechnicianCard[]>("/api/admin/technicians")
      .then(setTechs)
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateTech = async (
    id: number,
    payload: { is_verified?: boolean; approval_status?: "pending" | "approved" | "suspended" }
  ) => {
    try {
      await apiRequest(`/api/admin/technicians/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      showToast("Technician status updated.", "success");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Manage Technicians</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Verify profiles, approve pending applications, or suspend accounts.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading technicians…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Technician</th>
                  <th className="text-left px-6 py-3 font-semibold">Skill / Exp</th>
                  <th className="text-left px-6 py-3 font-semibold">Location / Fee</th>
                  <th className="text-left px-6 py-3 font-semibold">Rating</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-right px-6 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {techs.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                        {t.full_name}
                        {t.is_verified && <CheckCircle2 className="h-4 w-4 text-blue-700" />}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.technician_code} • {t.email}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-slate-900 font-medium">{t.specialization}</p>
                      <p className="text-xs text-slate-500">{t.experience_years} yrs • {t.completed_jobs} jobs</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-slate-700 text-xs">{t.city || t.service_location}</p>
                      <p className="text-xs font-semibold text-slate-900">{formatINR(t.base_service_charge)}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-700">
                      {t.total_reviews > 0 && t.average_rating != null
                        ? `${t.average_rating.toFixed(1)} (${t.total_reviews})`
                        : "No reviews"}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={t.approval_status} />
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                      {t.approval_status !== "approved" && (
                        <button
                          type="button"
                          onClick={() => updateTech(t.id, { approval_status: "approved", is_verified: true })}
                          className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                        >
                          Approve & Verify
                        </button>
                      )}
                      {t.approval_status !== "suspended" ? (
                        <button
                          type="button"
                          onClick={() => updateTech(t.id, { approval_status: "suspended" })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateTech(t.id, { approval_status: "approved" })}
                          className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-semibold"
                        >
                          Reactivate
                        </button>
                      )}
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
