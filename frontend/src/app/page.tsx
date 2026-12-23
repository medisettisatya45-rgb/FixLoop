"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Cable,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Laptop,
  MapPin,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
  Timer,
  Wallet,
  Wrench,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RepairTimeline } from "@/components/RepairTimeline";

const CATEGORIES = [
  {
    name: "Smartphones",
    icon: Smartphone,
    price: "From ₹799",
    items: "Display, battery, charging port, speaker",
  },
  {
    name: "Laptops",
    icon: Laptop,
    price: "From ₹999",
    items: "Screen, keyboard, thermal service, motherboard",
  },
  {
    name: "Tablets",
    icon: Tablet,
    price: "From ₹999",
    items: "Digitizer, battery swap, connector repair",
  },
  {
    name: "Desktop Computers",
    icon: Monitor,
    price: "From ₹899",
    items: "PSU, SSD/RAM upgrades, GPU & boot diagnostics",
  },
  {
    name: "Accessories",
    icon: Cable,
    price: "From ₹399",
    items: "Headphones, chargers, docks, wearables",
  },
  {
    name: "Other Electronics",
    icon: Cpu,
    price: "From ₹699",
    items: "Routers, monitors, home electronics boards",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Submit Device Issue",
    desc: "Choose your device category, describe the fault, and upload clear JPG, PNG, or WEBP photos.",
  },
  {
    num: "02",
    title: "Preliminary AI Assessment",
    desc: "Receive an instant likely fault category, explanation, recommended next steps, and price range.",
  },
  {
    num: "03",
    title: "Book a Nearby Technician",
    desc: "Compare verified technicians on the map by specialization, experience, distance, and visit fee.",
  },
  {
    num: "04",
    title: "Track & Pay Securely",
    desc: "Follow live 6-stage repair progress and pay the final technician-confirmed invoice via Razorpay.",
  },
];

const PRICING_ROWS = [
  { service: "Smartphone Screen / Display Assembly", range: "₹1,800 – ₹6,500", visit: "₹199" },
  { service: "Smartphone Battery Replacement", range: "₹900 – ₹2,800", visit: "₹199" },
  { service: "Laptop Display / Flex Cable Repair", range: "₹2,500 – ₹8,500", visit: "₹299" },
  { service: "Laptop Thermal Cleaning & Fan Service", range: "₹900 – ₹2,600", visit: "₹299" },
  { service: "Tablet Digitizer / Touch Panel Repair", range: "₹2,200 – ₹7,000", visit: "₹249" },
  { service: "Desktop PSU / Storage Diagnostics", range: "₹1,200 – ₹6,000", visit: "₹349" },
];

const FAQS = [
  {
    q: "How does FixLoop’s AI-assisted fault diagnosis work?",
    a: "When you upload your device details and photo, our diagnostic interface analyzes symptoms and image metadata to suggest likely fault categories and an estimated repair range. Every report clearly notes whether a live ML model or transparent demo mode is active, and a technician always confirms the actual fault and final price.",
  },
  {
    q: "Are repair prices final before the technician inspects my device?",
    a: "No. Initial cost ranges are preliminary estimates so you can budget accurately. After physical inspection, your assigned technician enters the final confirmed repair cost before payment is requested.",
  },
  {
    q: "How are technicians verified on FixLoop?",
    a: "Technicians submit their specialization, years of experience, service location, and Technician ID. Our admin team reviews and approves profiles before marking them verified. Ratings are calculated strictly from real customer reviews after completed repairs.",
  },
  {
    q: "How does online payment work and is it secure?",
    a: "FixLoop uses server-side Razorpay order creation and HMAC-SHA256 signature verification. We never store card numbers, CVV, or banking credentials, and every completed transaction generates a downloadable invoice.",
  },
  {
    q: "Can I track my repair from request to completion?",
    a: "Yes. Every repair receives a unique Repair ID (e.g., FXL-2026-XXXXXX) with a live 6-step timeline: Request Received, Diagnosis Completed, Technician Assigned, Repair In Progress, Repair Completed, and Payment Completed.",
  },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-white border-b border-slate-100">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#eff6ff,transparent_55%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 text-xs font-semibold text-blue-800">
                  <Wrench className="h-3.5 w-3.5" />
                  Smart Electronic Repair & Reuse Marketplace
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-950 leading-[1.08]">
                  Repair Before{" "}
                  <span className="text-blue-700">Replace</span>
                </h1>

                <p className="text-lg sm:text-xl text-slate-600 max-w-2xl leading-relaxed">
                  Get your electronic devices repaired easily, affordably, and
                  sustainably. Connect with skilled nearby technicians, get
                  instant fault estimates, and track every step online.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    href="/customer/book"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-700 text-white font-semibold text-sm hover:bg-blue-800 transition-colors shadow-sm"
                  >
                    Book a Repair
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/technicians"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold text-sm hover:bg-slate-50 transition-colors"
                  >
                    <MapPin className="h-4 w-4 text-blue-700" />
                    Find Nearby Technicians
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 max-w-xl">
                  <div>
                    <p className="text-2xl font-bold text-slate-950">6+</p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Device Categories
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-950">6-Step</p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Live Repair Tracking
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-950">Upfront</p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Cost Breakdowns
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Marketplace Service Card Preview */}
              <div className="lg:col-span-5">
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                        Quick Estimate Preview
                      </p>
                      <h2 className="text-lg font-bold text-slate-950 mt-0.5">
                        What needs repairing today?
                      </h2>
                    </div>
                    <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <BrainCircuit className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {CATEGORIES.slice(0, 6).map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <Link
                          key={cat.name}
                          href={`/customer/book?category=${encodeURIComponent(cat.name)}`}
                          className="group flex flex-col items-center text-center p-3 rounded-xl border border-slate-200 hover:border-blue-600 hover:bg-blue-50/50 transition-all"
                        >
                          <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-blue-700 group-hover:text-white text-slate-700 flex items-center justify-center transition-colors">
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-800 mt-2 leading-tight">
                            {cat.name === "Desktop Computers"
                              ? "Desktops"
                              : cat.name === "Other Electronics"
                              ? "Others"
                              : cat.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-slate-950 text-white p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-blue-300 font-semibold">
                        Sample Preliminary Report
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        Laptop
                      </span>
                    </div>
                    <p className="text-sm font-semibold">
                      Detected Issue: Possible Display Problem
                    </p>
                    <p className="text-xs text-slate-300">
                      Estimated Repair Cost:{" "}
                      <span className="text-white font-semibold">₹1,500–₹3,500</span>
                    </p>
                    <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                      Preliminary assessment. A technician confirms the final fault and price.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DEVICE CATEGORIES */}
        <section className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Repair Categories
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                  Professional service for every device
                </h2>
              </div>
              <Link
                href="/services"
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
              >
                View full service catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.name}
                    href={`/customer/book?category=${encodeURIComponent(cat.name)}`}
                    className="group bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-600 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-700 group-hover:text-white flex items-center justify-center transition-colors">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                        {cat.price}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-950 mt-5">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">{cat.items}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* HOW FIXLOOP WORKS */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                How FixLoop Works
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                From fault report to fixed device in 4 steps
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-slate-200 p-6 bg-white hover:shadow-sm transition-shadow"
                >
                  <span className="text-xs font-bold tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                    STEP {step.num}
                  </span>
                  <h3 className="text-base font-bold text-slate-950 mt-4">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI-POWERED FAULT DIAGNOSIS */}
        <section className="py-16 lg:py-20 bg-slate-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                AI-Powered Fault Diagnosis
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                Know what might be wrong before you book a technician
              </h2>
              <p className="text-slate-300 text-base leading-relaxed">
                Upload device photos (JPG, PNG, WEBP) and describe symptoms. FixLoop
                returns structured fault categories, cost ranges, and recommended
                safety steps. Our backend provides a clean ML provider interface so
                a trained computer-vision model can be plugged in anytime.
              </p>
              <ul className="space-y-2.5 text-sm text-slate-200">
                {[
                  "Honest disclosure: transparent demo mode until a live ML model is connected",
                  "Confidence scores displayed strictly when supplied by a real model",
                  "Preliminary cost estimation to prevent surprise repair charges",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  href="/customer/diagnosis"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
                >
                  Try Fault Diagnosis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-sm font-semibold text-white">
                  Example Assessment Output
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
                  Demo Mode Disclosure
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800">
                  <p className="text-xs text-slate-400">Device</p>
                  <p className="font-semibold text-white mt-0.5">Laptop</p>
                </div>
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800">
                  <p className="text-xs text-slate-400">Estimated Repair Cost</p>
                  <p className="font-semibold text-blue-300 mt-0.5">₹1,500–₹3,500</p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 p-4 border border-slate-800">
                <p className="text-xs text-slate-400">Detected Issue</p>
                <p className="font-semibold text-white mt-0.5">
                  Possible Display Problem
                </p>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  &ldquo;Preliminary AI assessment. A technician must confirm the actual fault and final repair price.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FIND TRUSTED TECHNICIANS */}
        <section className="py-16 lg:py-20 bg-white border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Find Trusted Technicians
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                Location-aware discovery with admin verification
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Search nearby specialists by device type, experience, visit charge,
                and live availability. Customer ratings are computed strictly from
                verified completed repairs — never fabricated scores.
              </p>
              <Link
                href="/technicians"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
              >
                Explore Technicians Map
                <MapPin className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { name: "Arjun Menon", role: "Laptop Repair", exp: "7 yrs exp", city: "Indiranagar", fee: "₹299 visit" },
                { name: "Meera Iyer", role: "Mobile Repair", exp: "5 yrs exp", city: "Koramangala", fee: "₹199 visit" },
                { name: "Rohan Kulkarni", role: "Desktop Repair", exp: "9 yrs exp", city: "MG Road", fee: "₹349 visit" },
                { name: "Kavya Reddy", role: "Tablet Repair", exp: "4 yrs exp", city: "Jayanagar", fee: "₹249 visit" },
              ].map((t) => (
                <div
                  key={t.name}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{t.name}</span>
                    <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                      Verified
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600">{t.role}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200">
                    <span>{t.city} • {t.exp}</span>
                    <span className="font-semibold text-slate-800">{t.fee}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TRANSPARENT REPAIR PRICING */}
        <section className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Transparent Repair Pricing
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                Indicative price ranges, zero hidden fees
              </h2>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left px-6 py-4 font-semibold text-slate-700">
                        Repair Service
                      </th>
                      <th className="text-left px-6 py-4 font-semibold text-slate-700">
                        Indicative Repair Range
                      </th>
                      <th className="text-right px-6 py-4 font-semibold text-slate-700">
                        Inspection / Visit Charge
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PRICING_ROWS.map((row) => (
                      <tr key={row.service} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4 font-medium text-slate-900">
                          {row.service}
                        </td>
                        <td className="px-6 py-4 text-blue-700 font-semibold">
                          {row.range}
                        </td>
                        <td className="px-6 py-4 text-right text-slate-700 font-medium">
                          {row.visit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
                Final repair cost is confirmed by the assigned technician after physical diagnosis. GST (18%) applies at invoice generation.
              </div>
            </div>
          </div>
        </section>

        {/* REPAIR TRACKING PREVIEW */}
        <section className="py-16 lg:py-20 bg-white border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Live Repair Tracking
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                Every milestone visible with a unique Repair ID
              </h2>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Repair ID
                  </span>
                  <p className="text-lg font-bold text-slate-950">FXL-2026-1001A1</p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                  Dell Inspiron 15 • In Progress
                </span>
              </div>
              <RepairTimeline currentStatus="repair_in_progress" />
            </div>
          </div>
        </section>

        {/* WHY CHOOSE FIXLOOP */}
        <section className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Why Choose FixLoop?
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                Built for reliability, transparency, and longer device lifecycles
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: ShieldCheck,
                  title: "Admin-Verified Pros",
                  desc: "Technicians pass profile review before appearing verified in the marketplace.",
                },
                {
                  icon: Wallet,
                  title: "Upfront Cost Clarity",
                  desc: "Clear service fee, final confirmed cost, and GST breakdown on every invoice.",
                },
                {
                  icon: Timer,
                  title: "End-to-End Tracking",
                  desc: "Real-time notifications and status updates from intake to payment receipt.",
                },
                {
                  icon: Cpu,
                  title: "Less E-Waste",
                  desc: "Repairing functional hardware keeps valuable electronics in service longer.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-950">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Frequently Asked Questions
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950 mt-1">
                Common questions about FixLoop
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 hover:bg-slate-50"
                    >
                      <span className="text-sm font-semibold text-slate-900">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom CTA */}
            <div className="mt-14 rounded-3xl bg-slate-950 text-white p-8 sm:p-10 text-center space-y-4">
              <h3 className="text-2xl sm:text-3xl font-bold">
                Ready to repair your device?
              </h3>
              <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
                Create a free customer account or join as a repair technician to start
                managing bookings on FixLoop today.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/auth/customer/register"
                  className="px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold"
                >
                  Book a Repair
                </Link>
                <Link
                  href="/auth/technician/register"
                  className="px-6 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-white text-sm font-semibold"
                >
                  Register as Technician
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
