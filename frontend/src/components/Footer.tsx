import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Logo dark />
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Smart electronic device repair marketplace connecting customers with
              skilled technicians for reliable, transparent, and cost-effective repairs.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs text-blue-300 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" />
              Server-verified Razorpay payments
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Device Repair Services
                </Link>
              </li>
              <li>
                <Link href="/technicians" className="hover:text-white transition-colors">
                  Find Nearby Technicians
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About FixLoop
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Portals
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/auth/customer/login" className="hover:text-white transition-colors">
                  Customer Login
                </Link>
              </li>
              <li>
                <Link href="/auth/customer/register" className="hover:text-white transition-colors">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link href="/auth/technician/login" className="hover:text-white transition-colors">
                  Technician Login
                </Link>
              </li>
              <li>
                <Link href="/auth/technician/register" className="hover:text-white transition-colors">
                  Become a Technician
                </Link>
              </li>
              <li>
                <Link href="/auth/admin/login" className="hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Contact
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                <span>Indiranagar, Bengaluru, Karnataka 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-blue-400 shrink-0" />
                <span>+91 80 4123 0000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-blue-400 shrink-0" />
                <span>support@fixloop.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} FixLoop Technologies. All rights reserved.</p>
          <p>Built to extend electronic device lifecycles and reduce avoidable e-waste.</p>
        </div>
      </div>
    </footer>
  );
}
