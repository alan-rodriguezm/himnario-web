import { SERVICE_LABEL_VALUES, type SaveRepertoireInput, type ServiceLabel } from "@/lib/types";
import { normalizeHymnBody } from "@/lib/hymnBody";

export function isServiceLabel(value: unknown): value is ServiceLabel {
  return typeof value === "string" && (SERVICE_LABEL_VALUES as string[]).includes(value);
}

export function validateHymnInput(input: { number: number; title: string; key?: string; body?: string }): string | null {
  if (!Number.isInteger(input.number) || input.number < 1) return "El número de himno debe ser un entero positivo.";
  if (!input.title.trim()) return "El título es requerido.";
  if (!normalizeHymnBody(input.body ?? "").trim()) return "La letra/acordes del himno son requeridos.";
  return null;
}

export function validateRepertoireInput(input: SaveRepertoireInput): string | null {
  if (!input.event_name.trim()) return "El nombre del evento es requerido.";
  if (!input.event_date) return "La fecha del evento es requerida.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.event_date)) return "La fecha del evento es inválida.";
  if (!Array.isArray(input.items) || input.items.length < 1) return "Agrega al menos un himno.";
  const seen = new Set<string>();
  for (const item of input.items) {
    if (!item || typeof item.hymn_id !== "string" || !item.hymn_id.trim()) return "Himno inválido en el repertorio.";
    if (seen.has(item.hymn_id)) return "No se permiten himnos duplicados.";
    seen.add(item.hymn_id);
    if (item.service_label !== null && item.service_label !== undefined && !isServiceLabel(item.service_label)) {
      return "Etiqueta de himno inválida.";
    }
  }
  return null;
}
