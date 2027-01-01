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
    <section role="region" aria-labelledby="search-heading">
      <h2 id="search-heading" className="mb-2 text-sm font-semibold text-foreground">
        Buscar
      </h2>
      <label htmlFor="hymn-search" className="sr-only">
        Buscar por título o número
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
        className="mt-1 block text-xs text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        {hasQuery
          ? `${matches.length} ${matches.length === 1 ? "resultado" : "resultados"}`
          : ""}
      </span>

      {hasQuery && (
        <ul
          className="mt-2 max-h-64 overflow-y-auto border-t border-border"
          aria-label="Resultados de búsqueda"
        >
          {matches.length === 0 ? (
            <li className="px-2 py-3 text-sm text-muted-foreground">
              No se encontraron resultados para &quot;{query.trim()}&quot;.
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
                  className="flex h-auto w-full items-baseline justify-start gap-2 rounded-none border-b border-border px-2 py-2 text-left"
                >
                  <span className="min-w-8 font-mono text-xs font-bold text-primary">
                    {hymn.number}
                  </span>
                  <span className="flex-1 whitespace-normal text-sm text-foreground">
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
