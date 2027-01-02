"use client";

import { useEffect, useRef, useState } from "react";
import { PanelLeftClose } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
    <div className="divide-y divide-border">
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
            className="mt-0.5 size-9 shrink-0 self-start text-muted-foreground hover:text-foreground"
          >
            <PanelLeftClose aria-hidden="true" />
          </Button>
        </div>
      </div>

      {showCatalog && (
        <section aria-labelledby="catalog-heading" className="p-3">
          <h2 id="catalog-heading" className="sr-only">
            Catálogo
          </h2>
          <Badge variant="secondary" className="mb-2">{hymns.length} en catálogo</Badge>
          <ul
            className="max-h-72 overflow-y-auto rounded-md border border-border lg:max-h-[calc(100vh-10rem)]"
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
                    className={cn(
                      "flex w-full items-center gap-2 border-b border-border px-2 py-1.5 text-left text-sm last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
                      active
                        ? "bg-info font-semibold text-info-foreground"
                        : "text-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <span className="w-9 shrink-0 text-right font-mono text-xs text-muted-foreground">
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
