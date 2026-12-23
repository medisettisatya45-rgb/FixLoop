import React from "react";
import Link from "next/link";
import { Cpu, ShieldCheck, Target, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="space-y-4 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            About FixLoop
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950">
            Extending device lifespans through dependable local repair
          </h1>
          <p className="text-slate-600 text-lg leading-relaxed">
            Millions of repairable smartphones, laptops, tablets, and accessories are
            discarded prematurely every year due to opaque pricing, difficult fault
            diagnosis, and hard-to-find technicians. FixLoop bridges that gap with a
            modern, transparent repair marketplace.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              icon: Target,
              title: "Our Mission",
              text: "Make repair the obvious first choice before replacement by giving consumers clear estimates and reliable service workflows.",
            },
            {
              icon: Cpu,
              title: "E-Waste Reduction",
              text: "Every repaired laptop or phone keeps batteries, displays, and rare metals in active use instead of entering landfills.",
            },
            {
              icon: Users,
              title: "Empowering Technicians",
              text: "Independent repair professionals get a dedicated job queue, customer scheduling, status management, and transparent earnings tracking.",
            },
            {
              icon: ShieldCheck,
              title: "Security & Honesty",
              text: "Role-based access control, bcrypt password hashing, server-verified Razorpay signatures, and transparent demo-mode disclosures.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-slate-950">{card.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{card.text}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-slate-950 text-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold">Repair Before Replace</h3>
            <p className="text-sm text-slate-300 mt-1">
              Have a device issue or want to join our technician network?
            </p>
          </div>
          <Link
            href="/contact"
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold text-center shrink-0"
          >
            Contact FixLoop
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
