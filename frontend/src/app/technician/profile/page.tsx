"use client";

import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { TECH_SPECIALIZATIONS, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/lib/toast-context";

export default function TechnicianProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const tp = user?.technician_profile;

  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    specialization: tp?.specialization || "Laptop Repair",
    experience_years: tp?.experience_years ?? 0,
    service_location: tp?.service_location || "",
    base_service_charge: tp?.base_service_charge ?? 299,
    bio: tp?.bio || "",
    is_available: tp?.is_available ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          experience_years: Number(form.experience_years),
          base_service_charge: Number(form.base_service_charge),
        }),
      });
      await refreshUser();
      showToast("Technician profile updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Technician Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          ID: <strong>{tp?.technician_code}</strong> • Status:{" "}
          <strong className="capitalize">{tp?.approval_status}</strong>
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Specialization
            </label>
            <select
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {TECH_SPECIALIZATIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Experience (Yrs)
            </label>
            <input
              type="number"
              min={0}
              value={form.experience_years}
              onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Visit Charge (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.base_service_charge}
              onChange={(e) => setForm({ ...form, base_service_charge: Number(e.target.value) })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Service Location
          </label>
          <input
            value={form.service_location}
            onChange={(e) => setForm({ ...form, service_location: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Bio / Skills Summary
          </label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-800 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={form.is_available}
            onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
            className="rounded border-slate-300 text-blue-700"
          />
          Available for new repair bookings
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
