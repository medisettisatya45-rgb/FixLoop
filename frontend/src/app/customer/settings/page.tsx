"use client";

import React, { useState } from "react";
import { Loader2, Lock, MessageSquareWarning } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/lib/toast-context";

export default function CustomerSettingsPage() {
  const { showToast } = useToast();
  const [pw, setPw] = useState({ current_password: "", new_password: "" });
  const [savingPw, setSavingPw] = useState(false);

  const [complaint, setComplaint] = useState({ subject: "", description: "" });
  const [sendingComp, setSendingComp] = useState(false);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiRequest("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify(pw),
      });
      setPw({ current_password: "", new_password: "" });
      showToast("Password updated successfully.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Password change failed.", "error");
    } finally {
      setSavingPw(false);
    }
  };

  const submitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingComp(true);
    try {
      await apiRequest("/api/complaints", {
        method: "POST",
        body: JSON.stringify(complaint),
      });
      setComplaint({ subject: "", description: "" });
      showToast("Support ticket submitted to FixLoop admin.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit ticket.", "error");
    } finally {
      setSendingComp(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Settings & Support</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your password security or raise a support request.
        </p>
      </div>

      <form
        onSubmit={changePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
          <Lock className="h-4 w-4 text-blue-700" />
          Change Password
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pw.current_password}
            onChange={(e) => setPw({ ...pw, current_password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min 6 chars)"
            value={pw.new_password}
            onChange={(e) => setPw({ ...pw, new_password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={savingPw}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
        >
          {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
          Update Password
        </button>
      </form>

      <form
        onSubmit={submitComplaint}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
          <MessageSquareWarning className="h-4 w-4 text-blue-700" />
          Raise a Complaint / Support Ticket
        </h2>
        <input
          required
          placeholder="Subject"
          value={complaint.subject}
          onChange={(e) => setComplaint({ ...complaint, subject: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <textarea
          required
          minLength={10}
          rows={3}
          placeholder="Describe your issue…"
          value={complaint.description}
          onChange={(e) => setComplaint({ ...complaint, description: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <button
          type="submit"
          disabled={sendingComp}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
        >
          {sendingComp && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Ticket
        </button>
      </form>
    </div>
  );
}
