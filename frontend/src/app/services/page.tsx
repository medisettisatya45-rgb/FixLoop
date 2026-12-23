import React from "react";
import Link from "next/link";
import { ArrowRight, Cable, Cpu, Laptop, Monitor, Smartphone, Tablet } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const SERVICE_GROUPS = [
  {
    category: "Smartphones",
    icon: Smartphone,
    services: [
      { name: "Display / OLED / LCD Replacement", range: "₹1,800 – ₹6,500" },
      { name: "Battery Diagnostics & Replacement", range: "₹900 – ₹2,800" },
      { name: "Charging Port / USB-C Repair", range: "₹600 – ₹2,200" },
      { name: "Speaker, Mic & Audio IC Repair", range: "₹700 – ₹2,400" },
    ],
  },
  {
    category: "Laptops",
    icon: Laptop,
    services: [
      { name: "Display Panel & eDP Cable Repair", range: "₹2,500 – ₹8,500" },
      { name: "Keyboard & Trackpad Replacement", range: "₹1,200 – ₹4,200" },
      { name: "Fan Cleaning & Thermal Repasting", range: "₹900 – ₹2,600" },
      { name: "Motherboard & Power Rail Service", range: "₹1,800 – ₹9,000" },
    ],
  },
  {
    category: "Tablets",
    icon: Tablet,
    services: [
      { name: "Digitizer / Touch Screen Repair", range: "₹2,200 – ₹7,000" },
      { name: "Battery Swap & Charging Check", range: "₹1,400 – ₹3,800" },
      { name: "Housing / Bent Frame Realignment", range: "₹1,200 – ₹4,000" },
    ],
  },
  {
    category: "Desktop Computers",
    icon: Monitor,
    services: [
      { name: "PSU / No-Power Fault Diagnostics", range: "₹1,200 – ₹3,500" },
      { name: "SSD / RAM Upgrade & OS Tuning", range: "₹800 – ₹3,000" },
      { name: "Cooling, Thermal & Dust Servicing", range: "₹800 – ₹2,400" },
    ],
  },
  {
    category: "Accessories",
    icon: Cable,
    services: [
      { name: "Headphone & Audio Jack Repair", range: "₹400 – ₹1,600" },
      { name: "Charger / Adapter Fault Check", range: "₹350 – ₹1,200" },
      { name: "Smartwatch Battery / Strap Mount", range: "₹600 – ₹2,000" },
    ],
  },
  {
    category: "Other Electronics",
    icon: Cpu,
    services: [
      { name: "Wi-Fi Routers & Power Adapters", range: "₹700 – ₹2,500" },
      { name: "External Monitors & Docks", range: "₹1,200 – ₹5,000" },
      { name: "General PCB & Connector Inspection", range: "₹800 – ₹3,500" },
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Service Catalog
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 mt-1">
            Electronic repair services & pricing
          </h1>
          <p className="text-slate-600 mt-3 leading-relaxed">
            Explore transparent preliminary repair ranges across every device category.
            Final pricing is always confirmed by your technician prior to work.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {SERVICE_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.category}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col"
              >
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-950">{group.category}</h2>
                </div>
                <ul className="divide-y divide-slate-100 flex-1 my-2">
                  {group.services.map((s) => (
                    <li key={s.name} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <span className="text-slate-700">{s.name}</span>
                      <span className="font-semibold text-blue-700 whitespace-nowrap">
                        {s.range}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/customer/book?category=${encodeURIComponent(group.category)}`}
                  className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
                >
                  Book {group.category} Repair
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
