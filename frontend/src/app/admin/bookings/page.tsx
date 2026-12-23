"use client";

import React, { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { BookingItem } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<BookingItem[]>("/api/admin/bookings")
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Bookings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          All customer-to-technician appointment schedules.
        </p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading bookings…</p>
        ) : bookings.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Repair ID</th>
                  <th className="text-left px-6 py-3 font-semibold">Customer</th>
                  <th className="text-left px-6 py-3 font-semibold">Technician</th>
                  <th className="text-left px-6 py-3 font-semibold">Slot</th>
                  <th className="text-left px-6 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{b.repair_code}</p>
                      <p className="text-xs text-slate-500">{b.device_summary}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">{b.customer_name}</td>
                    <td className="px-6 py-4">
                      <p className="text-slate-900 font-medium">{b.technician_name}</p>
                      <p className="text-xs text-slate-500">{b.technician_code}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-700">
                      {b.scheduled_date} • {b.time_slot}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={b.status} />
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
