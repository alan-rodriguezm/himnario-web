"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { parseCatalog } from "../lib/parser";
import type { Catalog, Hymn, HymnRecord, HymnUsageDetail } from "../lib/types";
import { isAdmin } from "../lib/supabase/auth";
import {
  createHymn,
  deleteHymn,
  getHymnUsageDetail,
  isSupabaseConfigured,
  listHymns,
  updateHymn,
} from "../lib/supabase/queries";
import { normalizeHymnBody } from "../lib/hymnBody";
import AppShell from "./AppShell";
import HymnCrudActions, {
  friendlyHymnError,
  nextHymnNumber,
  suggestBody,
} from "./hymn-admin/HymnCrudActions";
import type { HymnCrudMode, HymnCrudNotice, HymnForm } from "./hymn-admin/HymnCrudActions";
import HymnUsagePanel from "./hymn-admin/HymnUsagePanel";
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

  const [admin, setAdmin] = useState(false);
  const [formMode, setFormMode] = useState<HymnCrudMode>(null);
  const [form, setForm] = useState<HymnForm>({ number: "", title: "", key: "C", body: "" });
  const [formBusy, setFormBusy] = useState(false);
  const [notice, setNotice] = useState<HymnCrudNotice>(null);
  const [secondsLeft, setSecondsLeft] = useState(3);

  const [usageOpen, setUsageOpen] = useState(false);
  const [usageData, setUsageData] = useState<HymnUsageDetail | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState<string | null>(null);

  const closeUsage = useCallback((): void => {
    setUsageOpen(false);
    setUsageData(null);
    setUsageLoading(false);
    setUsageError(null);
  }, []);

  const selectHymn = useCallback((number: number): void => {
    setSelectedNumber(number);
    setOffset(0);
    closeUsage();
  }, [closeUsage]);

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

  useEffect(() => {
    void isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, []);

  useEffect(() => {
    if (!notice) return;
    setSecondsLeft(3);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setNotice(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [notice]);

  const selectedHymn =
    catalog?.hymns.find((h) => h.number === selectedNumber) ?? null;
  const selectedRecord = records.find((r) => r.number === selectedNumber) ?? null;
  const suggested = useMemo(() => nextHymnNumber(records), [records]);

  useEffect(() => {
    if (!usageOpen || !selectedRecord) return;
    let cancelled = false;
    void getHymnUsageDetail(selectedRecord.id)
      .then((detail) => {
        if (!cancelled) setUsageData(detail);
      })
      .catch((e) => {
        console.error("[hymn-admin] uso de himnos:", e);
        if (!cancelled) setUsageError("No se pudo cargar el uso. Intenta de nuevo.");
      })
      .finally(() => {
        if (!cancelled) setUsageLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [usageOpen, selectedRecord]);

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

  const show = (kind: "success" | "error", text: string) => setNotice({ kind, text });

  const openCreate = () => {
    if (!admin) return;
    setForm({ number: String(suggested), title: "", key: "C", body: suggestBody("C") });
    setNotice(null);
    closeUsage();
    setFormMode("create");
  };

  const openEdit = () => {
    if (!admin || !selectedRecord) return;
    setForm({
      number: String(selectedRecord.number),
      title: selectedRecord.title,
      key: selectedRecord.key || "C",
      body: normalizeHymnBody(selectedRecord.body),
    });
    setNotice(null);
    closeUsage();
    setFormMode("edit");
  };

  const closeForm = () => {
    if (formBusy) return;
    setFormMode(null);
    closeUsage();
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormBusy(true);
    const number = Number(form.number);
    try {
      const payload = { number, title: form.title, key: form.key, body: normalizeHymnBody(form.body) };
      if (formMode === "edit" && selectedRecord) {
        await updateHymn(selectedRecord.id, payload);
        show("success", "Himno actualizado.");
      } else {
        await createHymn(payload);
        show("success", "Himno creado.");
      }
      setFormMode(null);
      closeUsage();
      await load(number);
    } catch (err) {
      show("error", friendlyHymnError(err, number));
    } finally {
      setFormBusy(false);
    }
  };

  const remove = async () => {
    if (!selectedRecord) return;
    if (!confirm(`¿Eliminar "${selectedRecord.number}. ${selectedRecord.title}"? Si está en repertorios, se mostrará como faltante.`)) return;
    setFormBusy(true);
    try {
      await deleteHymn(selectedRecord.id);
      show("success", "Himno eliminado.");
      closeUsage();
      await load();
    } catch (err) {
      console.error("[hymn-admin] eliminar himno:", err);
      show("error", "No se pudo eliminar el himno. Intenta de nuevo.");
    } finally {
      setFormBusy(false);
    }
  };

  const toggleUsage = () => {
    if (!admin || !selectedRecord) return;
    if (usageOpen) {
      closeUsage();
      return;
    }
    setUsageData(null);
    setUsageError(null);
    setUsageLoading(true);
    setUsageOpen(true);
  };

  const crudActions = admin ? (
    <HymnCrudActions
      mode={formMode}
      form={form}
      busy={formBusy}
      notice={notice}
      secondsLeft={secondsLeft}
      selectedRecord={selectedRecord}
      onFormChange={setForm}
      onOpenCreate={openCreate}
      onOpenEdit={openEdit}
      onDelete={() => void remove()}
      onClose={closeForm}
      onNoticeClose={() => setNotice(null)}
      onSubmit={(e) => void submitForm(e)}
    />
  ) : null;

  const usageAction = admin ? (
    <div role="group" aria-label="Consulta de uso">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!selectedRecord || formBusy}
        aria-expanded={usageOpen}
        aria-controls={selectedRecord ? "hymn-usage-detail" : undefined}
        onClick={toggleUsage}
      >
        Consultar uso en repertorios
      </Button>
    </div>
  ) : null;

  const usageDetail = admin ? (
    <HymnUsagePanel
      open={usageOpen}
      loading={usageLoading}
      error={usageError}
      data={usageData}
      hymnLabel={selectedRecord ? `${selectedRecord.number}. ${selectedRecord.title}` : ""}
    />
  ) : null;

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

        {formMode !== null ? (
          crudActions
        ) : status === "ready" && view ? (
          <HymnDisplay
            hymn={view}
            offset={offset}
            onUp={handleUp}
            onDown={handleDown}
            onReset={handleReset}
            navigator={
              <HymnNavigator
                hymns={catalog?.hymns ?? []}
                value={selectedNumber}
                onNavigate={selectHymn}
              />
            }
            adminActions={crudActions}
            usageAction={usageAction}
            usageDetail={usageDetail}
          />
        ) : null}
      </div>
    </AppShell>
  );
}
