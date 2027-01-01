import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ServiceLabel } from "@/lib/types";

export const SERVICE_LABEL_OPTIONS: Array<{ value: ServiceLabel | ""; label: string }> = [
  { value: "", label: "Sin etiqueta" },
  { value: "santa_cena", label: "Santa Cena" },
  { value: "ofrenda", label: "Ofrenda" },
  { value: "final", label: "Final" },
];

const LABEL_META: Record<ServiceLabel, { label: string; className: string }> = {
  santa_cena: { label: "Santa Cena", className: "border-info-border bg-info text-info-foreground" },
  ofrenda: { label: "Ofrenda", className: "border-warning-border bg-warning text-warning-foreground" },
  final: { label: "Final", className: "border-success-border bg-success text-success-foreground" },
};

export function serviceLabelText(value: ServiceLabel | null | undefined): string | null {
  if (!value) return null;
  return LABEL_META[value]?.label ?? null;
}

export default function ServiceLabelBadge({ label }: { label: ServiceLabel | null | undefined }) {
  if (!label) return null;
  const meta = LABEL_META[label];
  return (
    <Badge variant="outline" className={cn("rounded-full font-medium", meta.className)}>
      {meta.label}
    </Badge>
  );
}
