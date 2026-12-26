"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { Hymn } from "../lib/types";

interface HymnSearchProps {
  hymns: Hymn[];
  query: string;
  onQueryChange: (value: string) => void;
  selectedNumber: number | null;
  onSelect: (number: number) => void;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function HymnSearch({
  hymns,
  query,
  onQueryChange,
  selectedNumber,
  onSelect,
}: HymnSearchProps) {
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
    <section role="region" aria-labelledby="search-heading" className="p-3">
      <h2 id="search-heading" className="mb-2 text-sm font-semibold text-slate-900">
        Buscar himno
      </h2>
      <label htmlFor="hymn-search" className="sr-only">
        Buscar himno por título o número
      </label>
      <Input
        type="search"
        id="hymn-search"
        className="h-9 w-full"
        placeholder="Título o número…"
        autoComplete="off"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onQueryChange("");
        }}
        aria-describedby="search-status"
      />
      <span
        id="search-status"
        className="mt-1 block text-xs text-slate-600"
        role="status"
        aria-live="polite"
      >
        {hasQuery
          ? `${matches.length} ${matches.length === 1 ? "resultado" : "resultados"}`
          : ""}
      </span>

      {hasQuery && (
        <ul
          className="mt-2 max-h-64 overflow-y-auto border-t border-slate-200"
          aria-label="Resultados de búsqueda"
        >
          {matches.length === 0 ? (
            <li className="px-2 py-3 text-sm text-slate-600">
              No se encontraron himnos para &quot;{query.trim()}&quot;.
            </li>
          ) : (
            matches.map((hymn) => (
              <li key={hymn.number ?? `x-${hymn.title}`}>
                <Button
                  type="button"
                  variant="ghost"
                  aria-current={hymn.number === selectedNumber ? "true" : undefined}
                  onClick={() => {
                    if (hymn.number !== null) {
                      onSelect(hymn.number);
                      onQueryChange("");
                    }
                  }}
                  className="flex h-auto w-full items-baseline justify-start gap-2 rounded-none border-b border-slate-100 px-2 py-2 text-left hover:bg-slate-100"
                >
                  <span className="min-w-8 font-mono text-xs font-bold text-blue-700">
                    {hymn.number}
                  </span>
                  <span className="flex-1 whitespace-normal text-sm text-slate-900">
                    {hymn.title || "(Sin título)"}
                  </span>
                </Button>
              </li>
            ))
          )}
        </ul>
      )}
    </section>
  );
}
