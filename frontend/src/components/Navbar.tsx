"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { dashboardPathForRole, useAuth } from "@/lib/auth-context";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/technicians", label: "Find Technicians" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [signupMenuOpen, setSignupMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "text-blue-700 bg-blue-50"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href={dashboardPathForRole(user.role)}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors"
              >
                {user.role === "admin"
                  ? "Admin Portal"
                  : user.role === "technician"
                  ? "Technician Portal"
                  : "Customer Dashboard"}
              </Link>
              <button
                type="button"
                onClick={() => logout("/")}
                className="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMenuOpen((v) => !v);
                    setSignupMenuOpen(false);
                  }}
                  onBlur={() => setTimeout(() => setLoginMenuOpen(false), 180)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  Login
                  <ChevronDown className="h-4 w-4" />
                </button>
                {loginMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-50">
                    <Link
                      href="/auth/customer/login"
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-medium"
                    >
                      Customer Login
                    </Link>
                    <Link
                      href="/auth/technician/login"
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-medium"
                    >
                      Technician Login
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <Link
                      href="/auth/admin/login"
                      className="block px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      Admin Login
                    </Link>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSignupMenuOpen((v) => !v);
                    setLoginMenuOpen(false);
                  }}
                  onBlur={() => setTimeout(() => setSignupMenuOpen(false), 180)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors shadow-sm"
                >
                  Sign Up
                  <ChevronDown className="h-4 w-4" />
                </button>
                {signupMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 z-50">
                    <Link
                      href="/auth/customer/register"
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-medium"
                    >
                      Join as Customer
                    </Link>
                    <Link
                      href="/auth/technician/register"
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 font-medium"
                    >
                      Join as Technician
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardPathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-700 text-white"
                >
                  Open Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout("/");
                  }}
                  className="text-center px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/customer/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 text-slate-800"
                >
                  Customer Login
                </Link>
                <Link
                  href="/auth/technician/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2 rounded-lg text-sm font-semibold border border-slate-300 text-slate-800"
                >
                  Technician Login
                </Link>
                <Link
                  href="/auth/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Admin Login
                </Link>
                <Link
                  href="/auth/customer/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-700 text-white"
                >
                  Sign Up as Customer
                </Link>
                <Link
                  href="/auth/technician/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white"
                >
                  Register as Technician
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
