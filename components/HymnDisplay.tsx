"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { Hymn } from "../lib/types";
import { formatToneLabel, transposeHymn } from "../lib/transpose";
import TransposeControls from "./TransposeControls";

interface HymnDisplayProps {
  hymn: Hymn | null;
  offset: number;
  onUp: () => void;
  onDown: () => void;
  onReset: () => void;
  navigator?: ReactNode;
  titleBadge?: ReactNode;
  adminActions?: ReactNode;
  usageAction?: ReactNode;
  usageDetail?: ReactNode;
}

export default function HymnDisplay({
  hymn,
  offset,
  onUp,
  onDown,
  onReset,
  navigator,
  titleBadge,
  adminActions,
  usageAction,
  usageDetail,
}: HymnDisplayProps) {
  const view = useMemo(
    () => (hymn ? transposeHymn(hymn, offset) : null),
    [hymn, offset]
  );

  if (!hymn || !view) {
    return (
      <Card id="hymn-display" tabIndex={-1} className="p-6 text-muted-foreground outline-none">
        Selecciona un himno para visualizarlo.
      </Card>
    );
  }

  const tone = formatToneLabel(hymn.key, offset);
  const toneDisplay = !tone.isKnown
    ? "Tono desconocido"
    : tone.offset === 0
      ? tone.key
      : `${tone.key} ${tone.offset > 0 ? "+" : ""}${tone.offset}`;

  return (
    <article id="hymn-display" tabIndex={-1} aria-labelledby="hymn-title" className="outline-none">
      <Card className={cn(!hymn.valid && "border-destructive")}>
        <CardHeader className="gap-0 border-b pb-3">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge className="min-w-10 justify-center text-sm">{hymn.number ?? "?"}</Badge>
              <h2 id="hymn-title" className="flex-1 text-xl font-semibold sm:text-2xl">
                {hymn.title || "(Sin título)"}
                <span className="ml-1 font-normal text-muted-foreground" aria-live="polite">
                  ({toneDisplay})
                </span>
              </h2>
              {titleBadge}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {navigator}
                {adminActions}
                {usageAction}
              </div>
              <TransposeControls
                tone={tone}
                onUp={onUp}
                onDown={onDown}
                onReset={onReset}
              />
            </div>

            {usageDetail}
          </header>
        </CardHeader>

        <CardContent className="pt-4">
          {!hymn.valid && hymn.issues.length > 0 && (
            <Alert variant="destructive" className="mb-4">
              <AlertTitle>{hymn.issues[0]}</AlertTitle>
              <AlertDescription>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 font-bold text-destructive underline underline-offset-2"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.alert(
                        `Se ha detectado un problema con el número del himno: ${
                          hymn.number ?? "desconocido"
                        }. Por favor repórtelo.`
                      );
                    }
                  }}
                >
                  Reportar problema
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="overflow-x-auto font-mono text-[0.95rem] leading-relaxed">
            {view.segments.map((segment, i) => {
              if (segment.type === "chorus_start") {
                return (
                  <p
                    key={i}
                    className="mt-2 mb-1 border-l-4 border-info-border pl-2 text-xs font-bold uppercase tracking-wide text-info-foreground"
                  >
                    Coro
                  </p>
                );
              }
              if (segment.type === "chorus_end") return null;
              if (segment.type === "blank") {
                return <div key={i} className="h-3" aria-hidden="true" />;
              }

              const isChorus = segment.part === "chorus";

              if (segment.type === "chord") {
                const chords = segment.chords ?? [];
                const width = chords.reduce(
                  (max, chord) => Math.max(max, chord.column + chord.text.length),
                  0
                );
                return (
                  <div key={i} className={cn("mb-0", isChorus && "bg-info")}>
                    <div
                      className="relative whitespace-nowrap font-bold text-destructive"
                      style={{ width: `${width}ch`, height: "1.45em" }}
                    >
                      {chords.length === 0
                        ? "\u00A0"
                        : chords.map((chord, j) => (
                            <span
                              key={j}
                              className="absolute"
                              style={{ left: `${chord.column}ch` }}
                            >
                              {chord.text}
                            </span>
                          ))}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={i}
                  className={cn("mb-0.5 whitespace-pre text-foreground", isChorus && "bg-info")}
                >
                  {segment.text.length > 0 ? segment.text : "\u00A0"}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </article>
  );
}
