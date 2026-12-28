"use client";

import { useCallback, useEffect, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";

import { parseCatalog } from "../lib/parser";
import type { Catalog, Hymn, HymnRecord } from "../lib/types";
import { isSupabaseConfigured, listHymns } from "../lib/supabase/queries";
import AppShell from "./AppShell";
import HymnCrudActions from "./hymn-admin/HymnCrudActions";
import HymnDisplay from "./HymnDisplay";
import HymnNavigator from "./HymnNavigator";
import HymnSidebar from "./HymnSidebar";

const HYMNARIO_PATH = "/chodpro/himnario.cho";

type Status = "loading" | "ready" | "error";

export default function HymnApp() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [records, setRecords] = useState<HymnRecord[]>([]);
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

  const load = useCallback(async (preferredNumber?: number): Promise<void> => {
    try {
      let parsed: Catalog | null = null;
      let nextRecords: HymnRecord[] = [];
      if (isSupabaseConfigured()) {
        try {
          nextRecords = await listHymns();
          if (nextRecords.length > 0) {
            const synthetic = nextRecords
              .map((r) => `{number: ${r.number}} {title: ${r.title}} {key: ${r.key}}\n${r.body}`)
              .join("\n\n");
            parsed = parseCatalog(synthetic, "supabase/hymns");
          }
        } catch (dbErr) {
          if (typeof window !== "undefined") {
            console.warn("[himnario] db load failed, falling back to .cho:", dbErr);
          }
        }
      }

      if (!parsed || parsed.hymns.length === 0) {
        nextRecords = [];
        const response = await fetch(HYMNARIO_PATH, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(
            `No se pudo cargar ${HYMNARIO_PATH} (${response.status} ${response.statusText})`
          );
        }
        const text = await response.text();
        parsed = parseCatalog(text, "chodpro/himnario.cho");
      }

      if (parsed.hymns.length === 0) {
        throw new Error("No hay himnos disponibles. Importa el catálogo a la base de datos.");
      }
      setCatalog(parsed);
      setRecords(nextRecords);
      setStatus("ready");
      const preferred =
        preferredNumber !== undefined && parsed.hymns.some((h) => h.number === preferredNumber)
          ? preferredNumber
          : null;
      const first = parsed.hymns.find(
        (h) => typeof h.number === "number" && h.number >= 1
      );
      setSelectedNumber((prev) => {
        if (preferred !== null) return preferred;
        if (prev !== null && parsed.hymns.some((h) => h.number === prev)) return prev;
        return first ? first.number : null;
      });
    } catch (error) {
      setStatus("error");
      setErrorMsg("No se pudo cargar el catálogo de himnos (DB o archivo local).");
      setErrorHint(error instanceof Error ? error.message : String(error));
      if (typeof window !== "undefined") {
        console.warn("[himnario] error:", error);
      }
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedHymn =
    catalog?.hymns.find((h) => h.number === selectedNumber) ?? null;
  const selectedRecord = records.find((r) => r.number === selectedNumber) ?? null;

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
    <AppShell
      sidebar={({ onCollapse }) => (
        <HymnSidebar
          hymns={catalog?.hymns ?? []}
          selectedNumber={selectedNumber}
          onSelect={selectHymn}
          onCollapse={onCollapse}
        />
      )}
    >
      <div className="space-y-4">
        <HymnCrudActions
          selectedRecord={selectedRecord}
          allRecords={records}
          onMutated={async (selectNumber) => {
            await load(selectNumber);
          }}
        />

        <HymnNavigator
          hymns={catalog?.hymns ?? []}
          value={selectedNumber}
          onNavigate={selectHymn}
        />

        {status === "error" ? (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              <p>{errorMsg}</p>
              {errorHint && <p className="text-xs text-slate-500 mt-1">{errorHint}</p>}
            </AlertDescription>
          </Alert>
        ) : null}

        {status === "loading" ? (
          <Card className="p-4 text-sm text-slate-600">Cargando himnos…</Card>
        ) : null}

        {status === "ready" && view ? (
          <HymnDisplay hymn={view} offset={offset} onUp={handleUp} onDown={handleDown} onReset={handleReset} />
        ) : null}
      </div>
    </AppShell>
  );
}
