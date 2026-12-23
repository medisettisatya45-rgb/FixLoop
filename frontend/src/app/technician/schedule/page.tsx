"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Check, MapPin, Phone, X } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { BookingItem } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function TechnicianSchedulePage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<BookingItem[]>("/api/bookings")
      .then(setBookings)
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = async (id: number, status: "confirmed" | "rejected" | "completed") => {
    try {
      await apiRequest(`/api/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showToast(`Booking marked as ${status}.`, "success");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action failed.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Schedule & Bookings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage upcoming customer appointment slots and doorstep visits.
        </p>
      </div>

      {loading ? (
        <p className="p-10 text-center text-sm text-slate-500">Loading schedule…</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No scheduled bookings yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-950">{b.repair_code}</p>
                  <p className="text-sm text-slate-700">{b.device_summary}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <div className="text-xs text-slate-600 space-y-1.5">
                <p className="flex items-center gap-2 font-semibold text-blue-700">
                  <Calendar className="h-3.5 w-3.5" />
                  {b.scheduled_date} • {b.time_slot}
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{b.service_address}</span>
                </p>
                <p>
                  Customer: <strong>{b.customer_name}</strong>{" "}
                  {b.customer_phone && (
                    <a href={`tel:${b.customer_phone}`} className="text-blue-700 ml-1 hover:underline inline-flex items-center gap-0.5">
                      <Phone className="h-3 w-3" /> {b.customer_phone}
                    </a>
                  )}
                </p>
              </div>

              {b.status === "pending" && (
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => act(b.id, "confirmed")}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => act(b.id, "rejected")}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold"
                  >
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              )}
              {b.status === "confirmed" && (
                <button
                  type="button"
                  onClick={() => act(b.id, "completed")}
                  className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Mark Visit Completed
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
