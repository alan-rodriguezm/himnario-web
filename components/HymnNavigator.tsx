"use client";

import type { Hymn } from "../lib/types";

interface HymnNavigatorProps {
  hymns: Hymn[];
  value: number | null;
  onNavigate: (number: number) => void;
}

export default function HymnNavigator({ hymns, value, onNavigate }: HymnNavigatorProps) {
  const navigable = hymns.filter(
    (h): h is Hymn & { number: number } =>
      typeof h.number === "number" && h.number >= 1 && h.number <= 269
  );

  const index = navigable.findIndex((h) => h.number === value);
  const prev = index > 0 ? navigable[index - 1] : undefined;
  const next = index >= 0 && index < navigable.length - 1 ? navigable[index + 1] : undefined;

  return (
    <section
      className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm"
      aria-labelledby="nav-heading"
    >
      <h2 id="nav-heading" className="mb-3 text-lg font-semibold">
        Navegar por número
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="rounded-lg border border-blue-700 bg-blue-700 px-3 py-2 font-medium text-white hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Himnía anterior"
          onClick={() => prev && onNavigate(prev.number)}
          disabled={!prev}
        >
          ‹ Anterior
        </button>

        <label htmlFor="hymn-number" className="sr-only">
          Seleccionar número de himnía
        </label>
        <select
          id="hymn-number"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          value={value ?? ""}
          onChange={(event) => {
            const parsed = parseInt(event.target.value, 10);
            if (!Number.isNaN(parsed)) onNavigate(parsed);
          }}
        >
          {navigable.map((hymn) => (
            <option key={hymn.number} value={hymn.number}>
              {hymn.number} — {hymn.title || "Sin título"}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="rounded-lg border border-blue-700 bg-blue-700 px-3 py-2 font-medium text-white hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Himnía siguiente"
          onClick={() => next && onNavigate(next.number)}
          disabled={!next}
        >
          Siguiente ›
        </button>
      </div>
    </section>
  );
}
