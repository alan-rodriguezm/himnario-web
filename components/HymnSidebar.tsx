"use client";

import { useEffect, useRef, useState } from "react";
import { PanelLeftClose } from "lucide-react";

import { Button } from "@/components/ui/button";
import HymnSearch from "./HymnSearch";
import type { Hymn } from "../lib/types";

interface HymnSidebarProps {
  hymns: Hymn[];
  selectedNumber: number | null;
  onSelect: (number: number) => void;
  onCollapse: () => void;
}

export default function HymnSidebar({
  hymns,
  selectedNumber,
  onSelect,
  onCollapse,
}: HymnSidebarProps) {
  const [query, setQuery] = useState("");
  const selectedRef = useRef<HTMLButtonElement | null>(null);
  const showCatalog = query.trim().length === 0;

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedNumber, showCatalog, hymns]);

  return (
    <div className="divide-y divide-slate-200">
      <div className="p-3">
        <div className="mb-2 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <HymnSearch
              hymns={hymns}
              query={query}
              onQueryChange={setQuery}
              selectedNumber={selectedNumber}
              onSelect={onSelect}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Ocultar barra lateral"
            aria-expanded={true}
            title="Ocultar barra lateral"
            onClick={onCollapse}
            className="mt-0.5 h-9 w-9 shrink-0 self-start text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {showCatalog && (
        <section aria-labelledby="catalog-heading" className="p-3">
          <h2 id="catalog-heading" className="sr-only">
            Catálogo
          </h2>
          <p className="mb-2 text-xs text-slate-500">{hymns.length} en catálogo</p>
          <ul
            className="max-h-72 overflow-y-auto rounded-md border border-slate-200 lg:max-h-[calc(100vh-10rem)]"
            aria-label="Lista de himnos"
          >
            {hymns.map((hymn) => {
              const active = hymn.number === selectedNumber;
              return (
                <li key={hymn.number ?? `x-${hymn.title}`}>
                  <button
                    ref={active ? selectedRef : null}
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
