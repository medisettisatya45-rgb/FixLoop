"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Star, X } from "lucide-react";
import { apiRequest, formatDate, formatINR, mediaUrl } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { RepairRequest } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function CustomerRequestsPage() {
  const { showToast } = useToast();
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState<RepairRequest | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const load = () => {
    setLoading(true);
    apiRequest<RepairRequest[]>("/api/repairs")
      .then(setRepairs)
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelRepair = async (repairId: number) => {
    try {
      await apiRequest(`/api/repairs/${repairId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled", note: "Cancelled by customer." }),
      });
      showToast("Repair request cancelled.", "info");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not cancel request.", "error");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await apiRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify({
          repair_request_id: reviewTarget.id,
          rating,
          comment: comment.trim() || null,
        }),
      });
      showToast("Thank you! Your review has been published.", "success");
      setReviewTarget(null);
      setComment("");
      setRating(5);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit review.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">My Repair Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View all submitted devices, diagnoses, uploaded images, and technician updates.
          </p>
        </div>
        <Link
          href="/customer/book"
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          + New Request
        </Link>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading…</div>
      ) : repairs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="font-semibold text-slate-900">No requests found</p>
          <Link
            href="/customer/book"
            className="inline-flex px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold"
          >
            Book a Repair
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {repairs.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-950">{r.repair_code}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {r.device_brand} {r.device_model}{" "}
                    <span className="text-sm font-normal text-slate-500">
                      ({r.device_category})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Submitted {formatDate(r.created_at)} • {r.customer_location}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">
                    {r.final_cost != null ? "Final Confirmed Cost" : "Preliminary Estimate"}
                  </p>
                  <p className="text-base font-bold text-blue-700">
                    {r.final_cost != null
                      ? formatINR(r.final_cost)
                      : r.estimated_cost_min != null
                      ? `${formatINR(r.estimated_cost_min)} – ${formatINR(r.estimated_cost_max)}`
                      : "Pending"}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600">{r.problem_description}</p>

              {r.images.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {r.images.map((img) => (
                    <a
                      key={img.id}
                      href={mediaUrl(img.file_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={mediaUrl(img.file_url)}
                        alt={img.file_name}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}

              {r.latest_diagnosis && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Preliminary Diagnosis:</span>{" "}
                  {r.latest_diagnosis.detected_issue}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-600">
                  Technician:{" "}
                  <strong className="text-slate-900">
                    {r.technician_name || "Awaiting Assignment"}
                  </strong>
                </span>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/customer/track?id=${r.repair_code}`}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Track Timeline
                  </Link>
                  {r.status === "repair_completed" && !r.has_paid_payment && (
                    <Link
                      href={`/customer/payments?repairId=${r.id}`}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                    >
                      Pay Now
                    </Link>
                  )}
                  {["repair_completed", "payment_completed"].includes(r.status) &&
                    r.assigned_technician_id &&
                    !r.has_review && (
                      <button
                        type="button"
                        onClick={() => setReviewTarget(r)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        <Star className="h-3 w-3" /> Rate Technician
                      </button>
                    )}
                  {["request_received", "diagnosis_completed"].includes(r.status) && (
                    <button
                      type="button"
                      onClick={() => cancelRepair(r.id)}
                      className="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={submitReview}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-950">
                Review {reviewTarget.technician_name}
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Rating</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`w-10 h-10 rounded-xl border text-sm font-bold ${
                      rating >= n
                        ? "bg-blue-700 border-blue-700 text-white"
                        : "bg-white border-slate-300 text-slate-500"
                    }`}
                  >
                    {n}★
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Comment (Optional)
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your repair experience…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              Submit Verified Review
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
