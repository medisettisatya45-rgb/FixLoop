"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, BrainCircuit, ImagePlus, Loader2, Sparkles } from "lucide-react";
import { DEVICE_CATEGORIES, apiRequest, formatDateTime, formatINR } from "@/lib/api";
import { useToast } from "@/lib/toast-context";
import type { DiagnosisResult } from "@/lib/types";

export default function CustomerDiagnosisPage() {
  const { showToast } = useToast();
  const [category, setCategory] = useState<string>("Laptops");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [history, setHistory] = useState<DiagnosisResult[]>([]);

  const loadHistory = () => {
    apiRequest<DiagnosisResult[]>("/api/diagnosis/history")
      .then(setHistory)
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type)) {
      showToast("Please upload JPG, PNG, or WEBP only.", "error");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append("device_category", category);
      fd.append("device_brand", brand);
      fd.append("device_model", model);
      fd.append("problem_description", description);
      if (file) fd.append("image", file);
      const res = await apiRequest<DiagnosisResult>("/api/diagnosis/analyze", {
        method: "POST",
        body: fd,
      });
      setResult(res);
      loadHistory();
      showToast("Preliminary assessment completed.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Analysis failed", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">AI-Assisted Fault Diagnosis</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Upload device images and describe symptoms to receive a preliminary fault report.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <strong>Honest Mode Disclosure:</strong> Until a live ML computer-vision model is
          connected via backend environment variables (<code>AI_MODEL_PROVIDER</code>), FixLoop
          runs in transparent <strong>Demo Heuristic Mode</strong> using symptom analysis and
          basic image metadata inspection. Confidence scores are shown strictly when produced by
          a connected ML model.
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <form
          onSubmit={handleAnalyze}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-slate-950">Analyze a Device Issue</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {DEVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Brand (optional)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model (optional)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue (e.g., cracked screen, flickering lines, battery swelling, liquid spill)…"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-600 bg-slate-50 px-4 py-5 cursor-pointer text-xs font-semibold text-slate-700">
            <ImagePlus className="h-5 w-5 text-blue-700" />
            <span>{file ? file.name : "Upload JPG, PNG, or WEBP photo"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              className="hidden"
            />
          </label>

          {preview && (
            <div className="rounded-xl overflow-hidden border border-slate-200 max-h-48">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Preview" className="w-full h-48 object-cover" />
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Analyze Device Problem
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-blue-700" />
              Diagnosis Report
            </h2>
            {result && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                {result.is_ml_model_connected ? result.model_name || "ML Model" : "Demo Heuristic Mode"}
              </span>
            )}
          </div>

          {!result ? (
            <p className="text-sm text-slate-500 py-10 text-center">
              Submit a device issue to view the structured fault assessment here.
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="rounded-xl bg-slate-950 text-white p-5 space-y-1.5">
                <p className="text-xs text-blue-300 font-semibold">
                  Device: {result.device_category}
                </p>
                <p className="text-lg font-bold">{result.detected_issue}</p>
                <p className="text-sm text-slate-200 pt-1">
                  Estimated Repair Cost:{" "}
                  <strong className="text-white">
                    {formatINR(result.estimated_cost_min)} – {formatINR(result.estimated_cost_max)}
                  </strong>
                </p>
                {result.confidence_score != null && (
                  <p className="text-xs text-blue-300">
                    Confidence Score: {result.confidence_score.toFixed(1)}%
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Likely Problem Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.possible_categories.map((c) => (
                    <span
                      key={c}
                      className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{result.explanation}</p>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">Recommended Next Steps</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                  {result.recommended_steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-3 italic">
                &ldquo;{result.diagnosis_note}&rdquo;
              </p>

              <Link
                href={`/customer/book?category=${encodeURIComponent(result.device_category)}`}
                className="inline-flex w-full justify-center py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                Book a Technician for This Device
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-950">Past Assessments</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="px-6 py-4 flex flex-wrap justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{item.detected_issue}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.device_category} • {formatDateTime(item.created_at)}
                  </p>
                </div>
                <span className="font-semibold text-blue-700">
                  {formatINR(item.estimated_cost_min)} – {formatINR(item.estimated_cost_max)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
