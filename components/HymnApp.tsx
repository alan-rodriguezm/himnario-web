"use client";

import { useEffect, useState } from "react";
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
          throw new Error("El archivo no contiene himnías válidas.");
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
      issues: [`Número de himnía inválido: ${selectedNumber}`],
    };
  }

  return (
    <div className="space-y-4">
      <HymnSearch hymns={catalog?.hymns ?? []} onSelect={setSelectedNumber} />

      <HymnNavigator
        hymns={catalog?.hymns ?? []}
        value={selectedNumber}
        onNavigate={setSelectedNumber}
      />

      {status === "error" && (
        <div role="alert" className="rounded-lg border border-red-600 bg-red-50 px-4 py-3 text-red-800">
          <strong>No se pudo cargar el catálogo de himnos.</strong>
          <p className="mt-1">{errorMsg}</p>
          {errorHint && <p className="mt-1 font-mono text-sm">{errorHint}</p>}
        </div>
      )}

      <p className="text-sm text-slate-600" role="status" aria-live="polite">
        {status === "ready" && catalog
          ? `${catalog.totalHymns} himnías cargadas desde ${catalog.sourceFile}`
          : status === "loading"
            ? "Cargando himnario…"
            : "Error al cargar el catálogo"}
      </p>

      {status === "loading" ? (
        <section className="rounded-xl border border-slate-300 bg-white p-6 text-slate-600">
          Cargando himnario…
        </section>
      ) : (
        <HymnDisplay hymn={view} />
      )}
    </div>
  );
}
