"use client";

import React, { useEffect, useState } from "react";
import { apiRequest, formatDate, formatINR } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { RepairRequest, TechnicianCard } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminRepairsPage() {
  const { showToast } = useToast();
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [techs, setTechs] = useState<TechnicianCard[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiRequest<RepairRequest[]>("/api/admin/repairs"),
      apiRequest<TechnicianCard[]>("/api/admin/technicians"),
    ])
      .then(([r, t]) => {
        setRepairs(r);
        setTechs(t.filter((x) => x.approval_status !== "suspended"));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const assignTech = async (repairId: number, techId: number) => {
    try {
      await apiRequest(`/api/admin/repairs/${repairId}/assign`, {
        method: "POST",
        body: JSON.stringify({ technician_id: techId }),
      });
      showToast("Technician assigned to repair request.", "success");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Assignment failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">All Repair Requests</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor every device request and assign or reassign technicians directly.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading repairs…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Customer & Device</th>
                  <th className="text-left px-6 py-3 font-semibold">Cost</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                  <th className="text-left px-6 py-3 font-semibold">Assign Technician</th>
                  <th className="text-right px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repairs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-bold text-slate-900 whitespace-nowrap">
                      {r.repair_code}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        {r.device_brand} {r.device_model}
                      </p>
                      <p className="text-xs text-slate-500">{r.customer_name} • {r.device_category}</p>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      {r.final_cost != null ? (
                        <span className="font-bold text-blue-700">{formatINR(r.final_cost)}</span>
                      ) : r.estimated_cost_min != null ? (
                        `${formatINR(r.estimated_cost_min)}–${formatINR(r.estimated_cost_max)}`
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={r.assigned_technician_id || ""}
                        onChange={(e) => {
                          if (e.target.value) assignTech(r.id, Number(e.target.value));
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="">Unassigned…</option>
                        {techs.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.full_name} ({t.specialization})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(r.created_at)}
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
