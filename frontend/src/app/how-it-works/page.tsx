import React from "react";
import Link from "next/link";
import { ArrowRight, BrainCircuit, CheckCircle2, MapPin, ShieldCheck, Wrench } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const WORKFLOW = [
  {
    icon: Wrench,
    step: "Step 1",
    title: "Create a Repair Request",
    body: "Select your device category (smartphones, laptops, tablets, desktops, accessories, or others), enter brand/model, describe symptoms, and upload JPG, PNG, or WEBP photos.",
  },
  {
    icon: BrainCircuit,
    step: "Step 2",
    title: "Preliminary AI-Assisted Diagnosis",
    body: "FixLoop analyzes the submitted description and image metadata to highlight likely fault categories, next steps, and an indicative repair cost range.",
  },
  {
    icon: MapPin,
    step: "Step 3",
    title: "Choose & Book a Technician",
    body: "Use the interactive map to pick a nearby specialist based on specialization, experience, availability, and visit charges. Pick a date and time slot to receive your unique Repair ID.",
  },
  {
    icon: CheckCircle2,
    step: "Step 4",
    title: "Live 6-Stage Repair Tracking",
    body: "Track progress through Request Received, Diagnosis Completed, Technician Assigned, Repair In Progress, Repair Completed, and Payment Completed with in-app notifications.",
  },
  {
    icon: ShieldCheck,
    step: "Step 5",
    title: "Verified Online Payment & Invoice",
    body: "After the technician confirms the final cost, settle your bill using server-side verified Razorpay checkout and download your invoice instantly.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            How It Works
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 mt-1">
            A streamlined repair lifecycle from intake to invoice
          </h1>
        </div>

        <div className="space-y-5">
          {WORKFLOW.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col sm:flex-row gap-5 p-6 rounded-2xl border border-slate-200 bg-slate-50/50"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    {item.step}
                  </span>
                  <h2 className="text-lg font-bold text-slate-950 mt-0.5">{item.title}</h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/customer/book"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            Start a Repair Request <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/technicians"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
          >
            Browse Technicians
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
