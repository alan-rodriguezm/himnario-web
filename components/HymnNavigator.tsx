"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { Hymn } from "../lib/types";

interface HymnNavigatorProps {
  hymns: Hymn[];
  value: number | null;
  onNavigate: (number: number) => void;
}

export default function HymnNavigator({ hymns, value, onNavigate }: HymnNavigatorProps) {
  const navigable = hymns.filter(
    (h): h is Hymn & { number: number } =>
      typeof h.number === "number" && h.number >= 1
  );

  const index = navigable.findIndex((h) => h.number === value);
  const prev = index > 0 ? navigable[index - 1] : undefined;
  const next = index >= 0 && index < navigable.length - 1 ? navigable[index + 1] : undefined;

  return (
    <Card role="region" aria-labelledby="nav-heading" className="p-3">
      <h2 id="nav-heading" className="sr-only">
        Navegar por número
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Himnía anterior"
          onClick={() => prev && onNavigate(prev.number)}
          disabled={!prev}
        >
          ‹ Anterior
        </Button>

        <Select
          value={value !== null ? String(value) : undefined}
          onValueChange={(nextValue) => {
            const parsed = parseInt(nextValue, 10);
            if (!Number.isNaN(parsed)) onNavigate(parsed);
          }}
        >
          <SelectTrigger
            id="hymn-number"
            aria-label="Seleccionar número de himno"
            className="h-9 min-w-0 flex-1"
          >
            <SelectValue placeholder="Selecciona un himno" />
          </SelectTrigger>
          <SelectContent>
            {navigable.map((hymn) => (
              <SelectItem key={hymn.number} value={String(hymn.number)}>
                {hymn.number} — {hymn.title || "Sin título"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Himnía siguiente"
          onClick={() => next && onNavigate(next.number)}
          disabled={!next}
        >
          Siguiente ›
        </Button>
      </div>
    </Card>
  );
}
