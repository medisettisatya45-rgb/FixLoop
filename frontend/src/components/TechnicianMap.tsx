"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import type { TechnicianCard } from "@/lib/types";

interface TechnicianMapProps {
  technicians: TechnicianCard[];
  userLocation?: { lat: number; lng: number } | null;
  selectedId?: number | null;
  onSelect?: (tech: TechnicianCard) => void;
}

declare global {
  interface Window {
    google?: {
      maps: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => unknown;
        Marker: new (opts: Record<string, unknown>) => {
          addListener: (event: string, cb: () => void) => void;
        };
      };
    };
  }
}

export function TechnicianMap({
  technicians,
  userLocation,
  selectedId,
  onSelect,
}: TechnicianMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || "";
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [googleReady, setGoogleReady] = useState(false);

  // Dynamically load Google Maps JS API only when a real key is configured
  useEffect(() => {
    if (!apiKey) return;
    if (window.google?.maps) {
      setGoogleReady(true);
      return;
    }
    const existing = document.getElementById("fixloop-gmaps-script");
    if (existing) {
      existing.addEventListener("load", () => setGoogleReady(true));
      return;
    }
    const script = document.createElement("script");
    script.id = "fixloop-gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleReady(true);
    document.head.appendChild(script);
  }, [apiKey]);

  useEffect(() => {
    if (!googleReady || !mapRef.current || !window.google?.maps) return;
    const center = userLocation || { lat: 12.9716, lng: 77.5946 };
    const map = new window.google.maps.Map(mapRef.current, {
      center,
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: false,
    });
    if (userLocation) {
      new window.google.maps.Marker({
        position: userLocation,
        map,
        title: "Your Location",
      });
    }
    technicians.forEach((t) => {
      if (t.latitude != null && t.longitude != null) {
        const marker = new window.google.maps.Marker({
          position: { lat: t.latitude, lng: t.longitude },
          map,
          title: `${t.full_name} — ${t.specialization}`,
        });
        marker.addListener("click", () => onSelect?.(t));
      }
    });
  }, [googleReady, technicians, userLocation, onSelect]);

  // Compute normalized coordinates for interactive fallback map canvas
  const plotted = useMemo(() => {
    const valid = technicians.filter((t) => t.latitude != null && t.longitude != null);
    const lats = valid.map((t) => t.latitude as number);
    const lngs = valid.map((t) => t.longitude as number);
    if (userLocation) {
      lats.push(userLocation.lat);
      lngs.push(userLocation.lng);
    }
    if (lats.length === 0) return { pins: [], userPin: null };

    const minLat = Math.min(...lats) - 0.02;
    const maxLat = Math.max(...lats) + 0.02;
    const minLng = Math.min(...lngs) - 0.02;
    const maxLng = Math.max(...lngs) + 0.02;
    const latSpan = Math.max(maxLat - minLat, 0.05);
    const lngSpan = Math.max(maxLng - minLng, 0.05);

    const project = (lat: number, lng: number) => ({
      x: 10 + ((lng - minLng) / lngSpan) * 80,
      y: 90 - ((lat - minLat) / latSpan) * 80,
    });

    return {
      pins: valid.map((t) => ({
        tech: t,
        ...project(t.latitude as number, t.longitude as number),
      })),
      userPin: userLocation ? project(userLocation.lat, userLocation.lng) : null,
    };
  }, [technicians, userLocation]);

  if (apiKey) {
    return (
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm h-[420px] relative">
        <div ref={mapRef} className="w-full h-full" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 text-white shadow-sm h-[420px] relative">
      {/* Subtle coordinate grid */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #3b82f6 1px, transparent 1px), linear-gradient(to bottom, #3b82f6 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/60 via-blue-950/40 to-slate-900/70" />

      {/* Top label */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-slate-950/70 backdrop-blur border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-200">
          <MapPin className="h-3.5 w-3.5 text-blue-400" />
          Interactive Coordinate Map Preview (Bengaluru Demo Grid)
        </div>
        <span className="text-[11px] text-slate-400">
          Add <code className="text-blue-300">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> for live Google Maps
        </span>
      </div>

      {/* Concentric distance rings */}
      <div className="relative w-full h-[368px]">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-blue-500/20 pointer-events-none" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-blue-500/15 pointer-events-none" />

        {plotted.userPin && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
            style={{ left: `${plotted.userPin.x}%`, top: `${plotted.userPin.y}%` }}
          >
            <div className="w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg ring-4 ring-blue-500/40 flex items-center justify-center">
              <Navigation className="h-4 w-4 text-blue-700" />
            </div>
            <span className="mt-1 text-[10px] font-semibold bg-white text-slate-900 px-2 py-0.5 rounded-full shadow">
              You
            </span>
          </div>
        )}

        {plotted.pins.map(({ tech, x, y }) => {
          const isSelected = tech.id === selectedId;
          return (
            <button
              key={tech.id}
              type="button"
              onClick={() => onSelect?.(tech)}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center group focus:outline-none"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold shadow-lg transition-transform ${
                  isSelected
                    ? "bg-white text-blue-800 scale-110 ring-4 ring-blue-400/60"
                    : "bg-blue-700 text-white hover:bg-blue-600 hover:scale-105"
                }`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="whitespace-nowrap">{tech.full_name.split(" ")[0]}</span>
                {tech.distance_km != null && (
                  <span className={isSelected ? "text-slate-600" : "text-blue-200"}>
                    {tech.distance_km} km
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {plotted.pins.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            No technicians match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
}
