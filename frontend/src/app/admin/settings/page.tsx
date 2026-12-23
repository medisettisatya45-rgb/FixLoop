"use client";

import React, { useEffect, useState } from "react";
import { apiRequest, formatDateTime } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { ComplaintItem } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

interface ContactMsg {
  id: number;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  created_at: string;
}

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);

  const load = () => {
    Promise.all([
      apiRequest<ComplaintItem[]>("/api/admin/complaints"),
      apiRequest<ContactMsg[]>("/api/admin/contact-messages"),
    ]).then(([c, m]) => {
      setComplaints(c);
      setMessages(m);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const resolveComplaint = async (id: number, status: "in_review" | "resolved") => {
    try {
      await apiRequest(`/api/admin/complaints/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          admin_response: status === "resolved" ? "Resolved by FixLoop Admin Team." : "Under review.",
        }),
      });
      showToast(`Complaint marked ${status}.`, "success");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Complaints & Inquiries</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage customer complaints and messages submitted from the public Contact page.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-950">Support Complaints</h2>
        </div>
        {complaints.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No complaints submitted.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {complaints.map((c) => (
              <div key={c.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{c.subject}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-slate-600">{c.description}</p>
                  <p className="text-[11px] text-slate-400">
                    {c.user_name} ({c.user_email}) • {formatDateTime(c.created_at)}
                  </p>
                </div>
                {c.status !== "resolved" && (
                  <div className="flex gap-2">
                    {c.status === "open" && (
                      <button
                        type="button"
                        onClick={() => resolveComplaint(c.id, "in_review")}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 text-xs font-semibold"
                      >
                        Mark In Review
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => resolveComplaint(c.id, "resolved")}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-950">Public Contact Form Messages</h2>
        </div>
        {messages.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No contact messages yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {messages.map((m) => (
              <div key={m.id} className="p-5 space-y-1">
                <p className="font-semibold text-slate-900 text-sm">{m.subject}</p>
                <p className="text-xs text-slate-600">{m.message}</p>
                <p className="text-[11px] text-slate-400">
                  {m.name} • {m.email} {m.phone ? `• ${m.phone}` : ""} • {formatDateTime(m.created_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
