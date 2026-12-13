"use client";

import { useMemo, useState } from "react";
import type { Hymn } from "../lib/types";

interface HymnSearchProps {
  hymns: Hymn[];
  onSelect: (number: number) => void;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function HymnSearch({ hymns, onSelect }: HymnSearchProps) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    const numeric = /^\d+$/.test(q);
    return hymns
      .filter((h) => {
        const numberText = h.number !== null ? String(h.number) : "";
        const byNumber = numeric && numberText.startsWith(q);
        const byTitle = normalize(h.title).includes(q);
        return byNumber || byTitle;
      })
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  }, [hymns, query]);

  const hasQuery = query.trim().length > 0;

  return (
    <section
      className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm"
      aria-labelledby="search-heading"
    >
      <h2 id="search-heading" className="mb-3 text-lg font-semibold">
        Buscar
      </h2>
      <label htmlFor="hymn-search" className="sr-only">
        Buscar himno por título o número
      </label>
      <input
        type="search"
        id="hymn-search"
        className="w-full rounded-lg border border-slate-300 p-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        placeholder="Buscar por título o número…"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setQuery("");
        }}
        aria-describedby="search-status"
      />
      <span id="search-status" className="mt-1 block text-sm text-slate-600" role="status" aria-live="polite">
        {hasQuery
          ? `${matches.length} ${matches.length === 1 ? "resultado" : "resultados"}`
          : ""}
      </span>

      {hasQuery && (
        <ul className="mt-2 max-h-80 overflow-y-auto border-t border-slate-200">
          {matches.length === 0 ? (
            <li className="px-2 py-3 text-slate-600">
              No se encontraron himnos para &quot;{query.trim()}&quot;.
            </li>
          ) : (
            matches.map((hymn) => (
              <li key={hymn.number ?? `x-${hymn.title}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (hymn.number !== null) {
                      onSelect(hymn.number);
                      setQuery("");
                    }
                  }}
                  className="flex w-full items-baseline gap-3 border-b border-slate-200 px-2 py-2 text-left hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <span className="min-w-[2.5rem] font-bold text-blue-700">
                    {hymn.number}
                  </span>
                  <span className="flex-1">{hymn.title || "(Sin título)"}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </section>
  );
}
