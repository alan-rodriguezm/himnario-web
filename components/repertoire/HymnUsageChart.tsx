"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, ChartPie } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { HymnUsageRow } from "@/lib/types";

const TOP_N = 8;

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const barConfig = {
  usos: { label: "Usos", color: "hsl(var(--chart-1))" },
} satisfies ChartConfig;

type ChartDatum = {
  key: string;
  label: string;
  usos: number;
};

function truncateLabel(label: string, max = 24): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

type ChartMode = "barras" | "torta";

export default function HymnUsageChart({ rows }: { rows: HymnUsageRow[] }) {
  const [mode, setMode] = useState<ChartMode>("barras");

  const { top, otros, total } = useMemo(() => {
    const sorted = [...rows]
      .filter((r) => r.usage_count > 0)
      .sort((a, b) => b.usage_count - a.usage_count || (a.number ?? 0) - (b.number ?? 0));
    const topRows = sorted.slice(0, TOP_N).map((r) => ({
      key: r.hymn_id,
      label: `${r.number}. ${r.title}`,
      usos: r.usage_count,
    }));
    const otros = sorted.slice(TOP_N).reduce((acc, r) => acc + r.usage_count, 0);
    const total = sorted.reduce((acc, r) => acc + r.usage_count, 0);
    return { top: topRows, otros, total };
  }, [rows]);

  if (top.length === 0) return null;

  const pieData: ChartDatum[] =
    otros > 0 ? [...top, { key: "otros", label: "Otros", usos: otros }] : top;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Himnos más usados</CardTitle>
        <CardDescription>
          Top {Math.min(TOP_N, top.length)} por cantidad de repertorios ({total} uso
          {total === 1 ? "" : "s"} en total).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          className="w-fit"
          value={mode}
          onValueChange={(value) => {
            if (value === "barras" || value === "torta") setMode(value);
          }}
          aria-label="Tipo de gráfico"
        >
          <ToggleGroupItem value="barras" aria-label="Ver gráfico de barras">
            <BarChart3 aria-hidden="true" />
            Barras
          </ToggleGroupItem>
          <ToggleGroupItem value="torta" aria-label="Ver gráfico de torta">
            <ChartPie aria-hidden="true" />
            Torta
          </ToggleGroupItem>
        </ToggleGroup>

        {mode === "barras" ? (
          <ChartContainer config={barConfig} className="h-[320px] w-full">
            <BarChart accessibilityLayer data={top} layout="vertical" margin={{ left: 4, right: 24 }}>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" hide domain={[0, "dataMax"]} />
              <YAxis
                dataKey="label"
                type="category"
                tickLine={false}
                axisLine={false}
                width={170}
                tickFormatter={(value: string) => truncateLabel(value)}
              />
              <ChartTooltip cursor={{ fill: "hsl(var(--muted))" }} content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="usos" fill="var(--color-usos)" radius={4} />
            </BarChart>
          </ChartContainer>
        ) : (
          <ChartContainer config={barConfig} className="mx-auto h-[320px] w-full">
            <PieChart accessibilityLayer>
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Pie data={pieData} dataKey="usos" nameKey="label" innerRadius={60} strokeWidth={2}>
                {pieData.map((entry, index) => (
                  <Cell key={entry.key} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
