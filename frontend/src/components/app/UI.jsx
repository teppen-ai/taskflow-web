import React from "react";

export function PageHeader({ eyebrow, title, subtitle, right, testid }) {
  return (
    <header
      className="border-b border-gray-200 bg-white px-8 py-6 flex items-end justify-between gap-6 flex-wrap"
      data-testid={testid || "page-header"}
    >
      <div className="min-w-0">
        {eyebrow && (
          <div className="font-mono-label text-[11px] tracking-[0.2em] text-gray-500 mb-2">
            ── {eyebrow}
          </div>
        )}
        <h1 className="font-display text-4xl sm:text-5xl text-gray-900 leading-none">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 text-sm text-gray-600 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {right && <div className="flex items-center gap-3">{right}</div>}
    </header>
  );
}

export function StatCard({ label, value, accent = false, testid }) {
  return (
    <div
      className={`border border-gray-200 p-6 ${accent ? "bg-[#002FA7] text-white" : "bg-white text-gray-900"}`}
      data-testid={testid}
    >
      <div
        className={`font-mono-label text-[11px] tracking-[0.2em] ${
          accent ? "text-blue-200" : "text-gray-500"
        }`}
      >
        {label}
      </div>
      <div className="font-display text-5xl mt-3 leading-none tabular-nums">
        {value}
      </div>
    </div>
  );
}

export function Pill({ children, color = "gray", testid }) {
  const map = {
    gray: "bg-gray-100 text-gray-700",
    blue: "bg-blue-50 text-[#002FA7]",
    yellow: "bg-yellow-100 text-yellow-800",
    green: "bg-emerald-100 text-emerald-800",
    red: "bg-red-100 text-red-800",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-mono-label tracking-wider uppercase ${map[color]}`}
      data-testid={testid}
    >
      {children}
    </span>
  );
}
