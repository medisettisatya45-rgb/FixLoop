"use client";

import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiRequest, formatDate } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { ReviewItem } from "@/lib/types";

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<ReviewItem[]>("/api/admin/reviews")
      .then(setReviews)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const removeReview = async (id: number) => {
    try {
      await apiRequest(`/api/admin/reviews/${id}`, { method: "DELETE" });
      showToast("Review removed and technician average updated.", "info");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Customer Reviews</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          All reviews are linked to completed repair records. Average ratings recalculate automatically.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No reviews submitted yet.</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-bold text-slate-900">{rev.customer_name}</span>
                  <span className="text-slate-400">→</span>
                  <span className="font-semibold text-blue-700">{rev.technician_name}</span>
                  <span className="text-xs font-bold text-amber-600">
                    {"★".repeat(rev.rating)} ({rev.rating}/5)
                  </span>
                </div>
                {rev.comment && <p className="text-sm text-slate-600">{rev.comment}</p>}
                <p className="text-xs text-slate-400">{formatDate(rev.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => removeReview(rev.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
