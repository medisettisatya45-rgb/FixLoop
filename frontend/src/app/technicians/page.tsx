"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CheckCircle2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TechnicianMap } from "@/components/TechnicianMap";
import { TECH_SPECIALIZATIONS, apiRequest, formatDate, formatINR } from "@/lib/api";
import type { TechnicianCard, TechnicianDetail } from "@/lib/types";
import { useToast } from "@/lib/toast-context";

export default function TechniciansDirectoryPage() {
  const { showToast } = useToast();
  const [technicians, setTechnicians] = useState<TechnicianCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("All");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<TechnicianCard | null>(null);
  const [profileDetail, setProfileDetail] = useState<TechnicianDetail | null>(null);

  const fetchTechnicians = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (specialization && specialization !== "All") {
        params.set("specialization", specialization);
      }
      if (availableOnly) params.set("available_only", "true");

      let data: TechnicianCard[];
      if (userLocation) {
        params.set("lat", String(userLocation.lat));
        params.set("lng", String(userLocation.lng));
        params.set("radius_km", "100");
        data = await apiRequest<TechnicianCard[]>(`/api/technicians/nearby?${params.toString()}`);
      } else {
        if (search.trim()) params.set("search", search.trim());
        data = await apiRequest<TechnicianCard[]>(`/api/technicians?${params.toString()}`);
      }

      if (search.trim() && userLocation) {
        const s = search.trim().toLowerCase();
        data = data.filter(
          (t) =>
            t.full_name.toLowerCase().includes(s) ||
            t.specialization.toLowerCase().includes(s) ||
            t.service_location.toLowerCase().includes(s)
        );
      }
      setTechnicians(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not load technicians", "error");
    } finally {
      setLoading(false);
    }
  }, [specialization, availableOnly, userLocation, search, showToast]);

  useEffect(() => {
    fetchTechnicians();
  }, [fetchTechnicians]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported in this browser.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        showToast("Location detected! Sorting technicians by distance.", "success");
      },
      () => {
        // Offer transparent demo Bengaluru reference coordinates if denied
        setUserLocation({ lat: 12.9716, lng: 77.5946 });
        showToast("Location permission declined. Using Bengaluru center as reference.", "info");
      }
    );
  };

  const openProfile = async (tech: TechnicianCard) => {
    setSelected(tech);
    try {
      const detail = await apiRequest<TechnicianDetail>(`/api/technicians/${tech.id}`);
      setProfileDetail(detail);
    } catch {
      setProfileDetail(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Nearby Technician Discovery
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
              Find trusted electronic repair technicians
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Ratings reflect verified customer reviews only. Unreviewed profiles show &ldquo;No reviews yet&rdquo;.
            </p>
          </div>
          <button
            type="button"
            onClick={detectLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm shrink-0"
          >
            <Navigation className="h-4 w-4" />
            {userLocation ? "Update My Location" : "Detect My Location"}
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, area, or device skill…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Specializations</option>
            {TECH_SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 font-medium px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Available now
          </label>
        </div>

        {/* Map */}
        <TechnicianMap
          technicians={technicians}
          userLocation={userLocation}
          selectedId={selected?.id}
          onSelect={(t) => openProfile(t)}
        />

        {/* Technician Cards */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : technicians.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="font-semibold text-slate-900">No technicians found</p>
            <p className="text-sm text-slate-500 mt-1">
              Try adjusting your specialization or search query.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {technicians.map((tech) => (
              <div
                key={tech.id}
                className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between transition-all ${
                  selected?.id === tech.id
                    ? "border-blue-600 ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-950 flex items-center gap-1.5">
                        {tech.full_name}
                        {tech.is_verified && (
                          <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0" />
                        )}
                      </h3>
                      <p className="text-xs font-medium text-blue-700 mt-0.5">
                        {tech.specialization}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        tech.is_available
                          ? "bg-blue-50 text-blue-800 border-blue-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {tech.is_available ? "Available" : "Busy"}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {tech.experience_years} years experience • {tech.completed_jobs} jobs
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        {tech.service_location}
                        {tech.distance_km != null ? ` (${tech.distance_km} km away)` : ""}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {tech.total_reviews > 0 && tech.average_rating != null ? (
                        <span className="font-semibold text-slate-800">
                          {tech.average_rating.toFixed(1)} ({tech.total_reviews} review{tech.total_reviews > 1 ? "s" : ""})
                        </span>
                      ) : (
                        <span>No customer reviews yet</span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-sm">
                    <span className="text-slate-500 text-xs">Estimated visit charge</span>
                    <span className="font-bold text-slate-950">
                      {formatINR(tech.base_service_charge)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => openProfile(tech)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Profile
                  </button>
                  <Link
                    href={`/customer/book?technicianId=${tech.id}`}
                    className="px-2.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold text-center"
                  >
                    Book
                  </Link>
                  <a
                    href={tech.phone ? `tel:${tech.phone}` : `mailto:${tech.email}`}
                    className="px-2.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold text-center inline-flex items-center justify-center gap-1"
                  >
                    <Phone className="h-3 w-3" />
                    Contact
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Profile Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                  {selected.full_name}
                  {selected.is_verified && <CheckCircle2 className="h-4 w-4 text-blue-700" />}
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.technician_code} • {selected.specialization}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setProfileDetail(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <p className="text-slate-600 leading-relaxed">
                {selected.bio || "Electronic device repair specialist registered with FixLoop."}
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500">Experience</span>
                  <p className="font-bold text-slate-900 mt-0.5">{selected.experience_years} Years</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500">Visit Charge</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {formatINR(selected.base_service_charge)}
                  </p>
                </div>
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                <p><strong>Location:</strong> {selected.service_location}</p>
                <p><strong>Phone:</strong> {selected.phone || "Available after booking"}</p>
                <p><strong>Email:</strong> {selected.email}</p>
                <p>
                  <strong>Verification:</strong>{" "}
                  {selected.is_verified
                    ? "Verified by FixLoop Admin"
                    : "Pending Admin Verification"}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h4 className="font-semibold text-slate-900 mb-3">
                  Customer Reviews ({profileDetail?.recent_reviews?.length ?? selected.total_reviews})
                </h4>
                {!profileDetail?.recent_reviews?.length ? (
                  <p className="text-xs text-slate-500">No verified customer reviews yet.</p>
                ) : (
                  <div className="space-y-3">
                    {profileDetail.recent_reviews.map((rev) => (
                      <div key={rev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900">{rev.customer_name}</span>
                          <span className="text-xs font-semibold text-amber-600">
                            {"★".repeat(rev.rating)} ({rev.rating}/5)
                          </span>
                        </div>
                        {rev.comment && (
                          <p className="text-xs text-slate-600 mt-1">{rev.comment}</p>
                        )}
                        <p className="text-[10px] text-slate-400 mt-1">{formatDate(rev.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <Link
                  href={`/customer/book?technicianId=${selected.id}`}
                  className="flex-1 text-center px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold"
                >
                  Book This Technician
                </Link>
                <a
                  href={selected.phone ? `tel:${selected.phone}` : `mailto:${selected.email}`}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50"
                >
                  Contact
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
