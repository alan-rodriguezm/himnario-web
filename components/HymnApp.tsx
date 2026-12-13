"use client";

import { useEffect, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { parseCatalog } from "../lib/parser";
import type { Catalog, Hymn } from "../lib/types";
import HymnDisplay from "./HymnDisplay";
import HymnNavigator from "./HymnNavigator";
import HymnSearch from "./HymnSearch";

const HYMNARIO_PATH = "/chodpro/himnario.cho";

type Status = "loading" | "ready" | "error";

export default function HymnApp() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [errorHint, setErrorHint] = useState<string>("");
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);

  const selectHymn = (number: number): void => {
    setSelectedNumber(number);
    setOffset(0);
  };

  const handleUp = (): void => setOffset((current) => current + 1);
  const handleDown = (): void => setOffset((current) => current - 1);
  const handleReset = (): void => setOffset(0);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const response = await fetch(HYMNARIO_PATH, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(
            `No se pudo cargar ${HYMNARIO_PATH} (${response.status} ${response.statusText})`
          );
        }
        const text = await response.text();
        const parsed = parseCatalog(text, "chodpro/himnario.cho");
        if (parsed.hymns.length === 0) {
          throw new Error("El archivo no contiene himnos válidos.");
        }
        if (cancelled) return;
        setCatalog(parsed);
        setStatus("ready");
        const first = parsed.hymns.find(
          (h) => typeof h.number === "number" && h.number >= 1 && h.number <= 269
        );
        setSelectedNumber(first ? first.number : null);
      } catch (error) {
        if (cancelled) return;
        setStatus("error");
        setErrorMsg("Asegúrate de que el archivo himnario.cho existe y es válido.");
        setErrorHint(error instanceof Error ? error.message : String(error));
        if (typeof window !== "undefined") {
          console.warn("[himnario] error:", error);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedHymn =
    catalog?.hymns.find((h) => h.number === selectedNumber) ?? null;

  let view: Hymn | null = selectedHymn;
  if (catalog && selectedNumber !== null && !selectedHymn) {
    view = {
      number: selectedNumber,
      title: "",
      key: "",
      lyrics: "",
      chords: [],
      segments: [],
      valid: false,
      issues: [`Número de himno inválido: ${selectedNumber}`],
    };
  }

  return (
    <div className="space-y-4">
      <HymnSearch hymns={catalog?.hymns ?? []} onSelect={selectHymn} />

      <HymnNavigator
        hymns={catalog?.hymns ?? []}
        value={selectedNumber}
        onNavigate={selectHymn}
      />

      {status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar el catálogo de himnos.</AlertTitle>
          <AlertDescription>
            <p>{errorMsg}</p>
            {errorHint && <p className="mt-1 font-mono text-sm">{errorHint}</p>}
          </AlertDescription>
        </Alert>
      )}

      <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
        {status === "ready" && catalog
          ? `${catalog.totalHymns} himnos cargados desde ${catalog.sourceFile}`
          : status === "loading"
            ? "Cargando himnario…"
            : "Error al cargar el catálogo"}
      </p>

      {status === "loading" ? (
        <Card className="space-y-3 p-6 text-muted-foreground" aria-busy="true">
          <p>Cargando himnario…</p>
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </Card>
      ) : (
        <HymnDisplay
          hymn={view}
          offset={offset}
          onUp={handleUp}
          onDown={handleDown}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
