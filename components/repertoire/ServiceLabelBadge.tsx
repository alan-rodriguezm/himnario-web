import type { ServiceLabel } from "@/lib/types";

export const SERVICE_LABEL_OPTIONS: Array<{ value: ServiceLabel | ""; label: string }> = [
  { value: "", label: "Sin etiqueta" },
  { value: "santa_cena", label: "Santa Cena" },
  { value: "ofrenda", label: "Ofrenda" },
  { value: "final", label: "Final" },
];

const LABEL_META: Record<ServiceLabel, { label: string; className: string }> = {
  santa_cena: { label: "Santa Cena", className: "bg-blue-100 text-blue-800 border-blue-200" },
  ofrenda: { label: "Ofrenda", className: "bg-amber-100 text-amber-900 border-amber-200" },
  final: { label: "Final", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
};

export function serviceLabelText(value: ServiceLabel | null | undefined): string | null {
  if (!value) return null;
  return LABEL_META[value]?.label ?? null;
}

export default function ServiceLabelBadge({ label }: { label: ServiceLabel | null | undefined }) {
  if (!label) return null;
  const meta = LABEL_META[label];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${meta.className}`}>
      {meta.label}
    </span>
  );
}
