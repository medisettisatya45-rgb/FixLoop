"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, CheckCircle2, MapPin, Navigation, Phone, Star } from "lucide-react";
import { TechnicianMap } from "@/components/TechnicianMap";
import { TECH_SPECIALIZATIONS, apiRequest, formatINR } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { TechnicianCard } from "@/lib/types";

export default function CustomerTechniciansPage() {
  const { showToast } = useToast();
  const [techs, setTechs] = useState<TechnicianCard[]>([]);
  const [spec, setSpec] = useState("All");
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<TechnicianCard | null>(null);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (spec !== "All") qs.set("specialization", spec);
      if (userLoc) {
        qs.set("lat", String(userLoc.lat));
        qs.set("lng", String(userLoc.lng));
        qs.set("radius_km", "100");
        setTechs(await apiRequest<TechnicianCard[]>(`/api/technicians/nearby?${qs}`));
      } else {
        setTechs(await apiRequest<TechnicianCard[]>(`/api/technicians?${qs}`));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load technicians", "error");
    }
  }, [spec, userLoc, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const detect = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserLoc({ lat: p.coords.latitude, lng: p.coords.longitude });
        showToast("Sorted by your current location.", "success");
      },
      () => {
        setUserLoc({ lat: 12.9716, lng: 77.5946 });
        showToast("Using Bengaluru center as reference location.", "info");
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Find Nearby Technicians</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Compare service distances, visit charges, and verified ratings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="All">All Specializations</option>
            {TECH_SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={detect}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            <Navigation className="h-4 w-4" />
            Detect Location
          </button>
        </div>
      </div>

      <TechnicianMap
        technicians={techs}
        userLocation={userLoc}
        selectedId={selected?.id}
        onSelect={setSelected}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {techs.map((t) => (
          <div
            key={t.id}
            className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between ${
              selected?.id === t.id ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-950 flex items-center gap-1.5">
                    {t.full_name}
                    {t.is_verified && <CheckCircle2 className="h-4 w-4 text-blue-700" />}
                  </p>
                  <p className="text-xs font-medium text-blue-700">{t.specialization}</p>
                </div>
                <span className="text-sm font-bold text-slate-900">
                  {formatINR(t.base_service_charge)}
                </span>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p className="flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {t.experience_years} yrs exp • {t.completed_jobs} completed
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {t.service_location}
                    {t.distance_km != null ? ` (${t.distance_km} km)` : ""}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  {t.total_reviews > 0 && t.average_rating != null
                    ? `${t.average_rating.toFixed(1)} (${t.total_reviews} reviews)`
                    : "No reviews yet"}
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Link
                href={`/customer/book?technicianId=${t.id}`}
                className="flex-1 text-center py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Book Technician
              </Link>
              <a
                href={t.phone ? `tel:${t.phone}` : `mailto:${t.email}`}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 hover:bg-slate-50"
              >
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
