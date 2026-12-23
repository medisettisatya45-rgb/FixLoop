import React from "react";

interface LogoProps {
  dark?: boolean;
  compact?: boolean;
}

export function Logo({ dark = false, compact = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={dark ? "#1E3A8A" : "#1D4ED8"}
        />
        <path
          d="M11 18C11 14.134 14.134 11 18 11C20.42 11 22.55 12.23 23.81 14.1"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M25 18C25 21.866 21.866 25 18 25C15.58 25 13.45 23.77 12.19 21.9"
          stroke="#93C5FD"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M21.8 14.2H24.6V11.4"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.2 21.8H11.4V24.6"
          stroke="#93C5FD"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="2.6" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`text-lg font-bold tracking-tight ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            Fix<span className={dark ? "text-blue-300" : "text-blue-700"}>Loop</span>
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide uppercase mt-0.5 ${
              dark ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Repair Before Replace
          </span>
        </span>
      )}
    </span>
  );
}
