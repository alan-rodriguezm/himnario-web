"use client";

import { useEffect, useRef, useState } from "react";

import HymnSearch from "./HymnSearch";
import type { Hymn } from "../lib/types";

interface HymnSidebarProps {
  hymns: Hymn[];
  selectedNumber: number | null;
  onSelect: (number: number) => void;
}

export default function HymnSidebar({
  hymns,
  selectedNumber,
  onSelect,
}: HymnSidebarProps) {
  const [query, setQuery] = useState("");
  const selectedRef = useRef<HTMLButtonElement | null>(null);
  const showCatalog = query.trim().length === 0;

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedNumber, showCatalog, hymns]);

  return (
    <div className="divide-y divide-slate-200">
      <HymnSearch
        hymns={hymns}
        query={query}
        onQueryChange={setQuery}
        selectedNumber={selectedNumber}
        onSelect={onSelect}
      />

      {showCatalog && (
        <section aria-labelledby="catalog-heading" className="hidden p-3 lg:block">
          <h2
            id="catalog-heading"
            className="mb-2 text-sm font-semibold text-slate-900"
          >
            Catálogo <span className="font-normal text-slate-500">({hymns.length})</span>
          </h2>
          <ul
            className="max-h-[26rem] overflow-y-auto rounded-md border border-slate-200"
            aria-label="Lista de himnos"
          >
            {hymns.map((hymn) => {
              const active = hymn.number === selectedNumber;
              return (
                <li key={hymn.number ?? `x-${hymn.title}`}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => {
                      if (hymn.number !== null) onSelect(hymn.number);
                    }}
                    className={[
                      "flex w-full items-center gap-2 border-b border-slate-100 px-2 py-1.5 text-left text-sm last:border-b-0",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700",
                      active
                        ? "bg-blue-50 font-semibold text-blue-800"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                    ].join(" ")}
                  >
                    <span className="w-9 shrink-0 text-right font-mono text-xs text-slate-500">
                      {hymn.number}
                    </span>
                    <span className="truncate">{hymn.title || "(Sin título)"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
