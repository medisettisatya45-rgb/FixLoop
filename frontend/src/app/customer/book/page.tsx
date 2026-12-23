"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DEVICE_CATEGORIES, apiRequest, formatINR } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/lib/toast-context";
import type {
  BookingItem,
  DiagnosisResult,
  RepairRequest,
  TechnicianCard,
} from "@/lib/types";

const TIME_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:00 AM - 01:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
  "06:00 PM - 08:00 PM",
];

function BookRepairInner() {
  const params = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState<string>(params.get("category") || "Laptops");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [purchaseYear, setPurchaseYear] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(user?.customer_profile?.default_address || "");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  const [technicians, setTechnicians] = useState<TechnicianCard[]>([]);
  const [selectedTechId, setSelectedTechId] = useState<string>(params.get("technicianId") || "");
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);

  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    repair: RepairRequest;
    booking?: BookingItem;
  } | null>(null);

  useEffect(() => {
    apiRequest<TechnicianCard[]>("/api/technicians?available_only=false")
      .then((list) => setTechnicians(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!location && user?.customer_profile?.default_address) {
      setLocation(user.customer_profile.default_address);
    }
  }, [user, location]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(e.target.files || []);
    const valid = chosen.filter((f) =>
      ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type)
    );
    if (valid.length !== chosen.length) {
      showToast("Only JPG, PNG, and WEBP image formats are allowed.", "error");
    }
    const merged = [...files, ...valid].slice(0, 4);
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
  };

  const removeImage = (idx: number) => {
    const next = files.filter((_, i) => i !== idx);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const runAiDiagnosis = async () => {
    if (!description.trim()) {
      showToast("Please describe the device problem before analyzing.", "error");
      return;
    }
    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append("device_category", category);
      fd.append("device_brand", brand);
      fd.append("device_model", model);
      fd.append("problem_description", description);
      if (files[0]) fd.append("image", files[0]);

      const result = await apiRequest<DiagnosisResult>("/api/diagnosis/analyze", {
        method: "POST",
        body: fd,
      });
      setDiagnosis(result);
      showToast("Preliminary assessment ready!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Diagnosis failed.", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim() || !description.trim() || !location.trim()) {
      showToast("Please fill in all required device and location fields.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("device_category", category);
      fd.append("device_brand", brand.trim());
      fd.append("device_model", model.trim());
      fd.append("problem_description", description.trim());
      fd.append("customer_location", location.trim());
      if (purchaseYear) fd.append("purchase_year", purchaseYear);
      fd.append("run_diagnosis", "true");
      files.forEach((f) => fd.append("images", f));

      const repair = await apiRequest<RepairRequest>("/api/repairs", {
        method: "POST",
        body: fd,
      });

      let booking: BookingItem | undefined;
      if (selectedTechId) {
        booking = await apiRequest<BookingItem>("/api/bookings", {
          method: "POST",
          body: JSON.stringify({
            repair_request_id: repair.id,
            technician_id: Number(selectedTechId),
            scheduled_date: scheduledDate,
            time_slot: timeSlot,
            service_address: location.trim(),
          }),
        });
      }

      setConfirmation({ repair, booking });
      showToast(`Repair request ${repair.repair_code} confirmed!`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit booking.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Booking Confirmed
          </p>
          <h1 className="text-2xl font-bold text-slate-950 mt-1">
            Repair ID: {confirmation.repair.repair_code}
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Your repair request for{" "}
            <strong>
              {confirmation.repair.device_brand} {confirmation.repair.device_model}
            </strong>{" "}
            has been created and saved.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-500">Status</span>
            <span className="font-semibold text-slate-900">
              {confirmation.booking ? "Technician Assigned" : "Diagnosis Completed"}
            </span>
          </div>
          {confirmation.repair.estimated_cost_min != null && (
            <div className="flex justify-between">
              <span className="text-slate-500">Preliminary Estimate</span>
              <span className="font-semibold text-blue-700">
                {formatINR(confirmation.repair.estimated_cost_min)} –{" "}
                {formatINR(confirmation.repair.estimated_cost_max)}
              </span>
            </div>
          )}
          {confirmation.booking && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Technician</span>
                <span className="font-semibold text-slate-900">
                  {confirmation.booking.technician_name} ({confirmation.booking.technician_code})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled Slot</span>
                <span className="font-semibold text-slate-900">
                  {confirmation.booking.scheduled_date} • {confirmation.booking.time_slot}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href={`/customer/track?id=${confirmation.repair.repair_code}`}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            Track This Repair
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setBrand("");
              setModel("");
              setDescription("");
              setFiles([]);
              setPreviews([]);
              setDiagnosis(null);
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Book Another Device
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Book a Device Repair</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Describe your device problem, preview AI-assisted fault diagnosis, and schedule a technician.
        </p>
      </div>

      <form onSubmit={handleSubmitBooking} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Device details card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-950">1. Device & Fault Details</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Device Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {DEVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Purchase Year (Optional)
                </label>
                <input
                  type="number"
                  min={2005}
                  max={2027}
                  value={purchaseYear}
                  onChange={(e) => setPurchaseYear(e.target.value)}
                  placeholder="e.g. 2023"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Device Brand *
                </label>
                <input
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Dell, Apple, Samsung, Lenovo…"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Device Model *
                </label>
                <input
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Inspiron 15, Galaxy S23…"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Problem Description *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe symptoms clearly (e.g., screen flickering, battery draining fast, water spill, fan noise)…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Upload Device Images (JPG, PNG, WEBP — max 4)
              </label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 px-4 py-6 cursor-pointer transition-colors">
                <ImagePlus className="h-6 w-6 text-blue-700 mb-1.5" />
                <span className="text-xs font-semibold text-slate-800">
                  Click to upload device photos
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  JPG, PNG, or WEBP up to 8 MB each
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                  {previews.map((src, idx) => (
                    <div
                      key={src}
                      className="relative rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Upload preview ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-950/75 text-white hover:bg-rose-600"
                        aria-label="Remove image"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={runAiDiagnosis}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-blue-300" />
              )}
              Analyze Device Problem
            </button>
          </div>

          {/* Booking / Technician selection */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-700" />
              2. Service Location & Technician Booking
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Customer Location / Full Address *
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Street, area, city, pincode"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Select Technician (Optional — or let admin assign)
              </label>
              <select
                value={selectedTechId}
                onChange={(e) => setSelectedTechId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Assign later / Let admin assign nearest pro</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name} — {t.specialization} ({t.city || t.service_location}) •{" "}
                    {formatINR(t.base_service_charge)} visit
                  </option>
                ))}
              </select>
            </div>

            {selectedTechId && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Time Slot
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Repair Request{selectedTechId ? " & Booking" : ""}
            </button>
          </div>
        </div>

        {/* Right sticky Diagnosis Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-blue-700" />
                Preliminary Diagnosis
              </h2>
              {diagnosis && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                  {diagnosis.is_ml_model_connected ? "ML Model" : "Demo Mode"}
                </span>
              )}
            </div>

            {!diagnosis ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  Click &ldquo;Analyze Device Problem&rdquo;
                </p>
                <p className="text-xs text-slate-500">
                  See likely problem categories, safety tips, and estimated repair cost
                  before confirming your booking.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                {!diagnosis.is_ml_model_connected && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Transparent Demo Mode: No live computer-vision ML model is connected.
                      Assessment uses symptom heuristics & image metadata only. No fabricated
                      confidence score is shown.
                    </span>
                  </div>
                )}

                <div className="rounded-xl bg-slate-950 text-white p-4 space-y-1.5">
                  <p className="text-xs text-blue-300 font-semibold">Detected Issue</p>
                  <p className="font-bold text-base">{diagnosis.detected_issue}</p>
                  <p className="text-xs text-slate-300 pt-1">
                    Estimated Repair Cost:{" "}
                    <span className="text-white font-bold">
                      {formatINR(diagnosis.estimated_cost_min)} –{" "}
                      {formatINR(diagnosis.estimated_cost_max)}
                    </span>
                  </p>
                  {diagnosis.confidence_score != null && (
                    <p className="text-xs text-blue-200">
                      Model Confidence: {diagnosis.confidence_score.toFixed(1)}%
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Possible Problem Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {diagnosis.possible_categories.map((cat) => (
                      <span
                        key={cat}
                        className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1">Explanation</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {diagnosis.explanation}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1">
                    Recommended Next Steps
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                    {diagnosis.recommended_steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 italic">
                  {diagnosis.diagnosis_note}
                </p>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

export default function BookRepairPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading booking form…</div>}>
      <BookRepairInner />
    </Suspense>
  );
}
