"use client";

import { useMemo } from "react";
import type { Hymn } from "../lib/types";
import { formatToneLabel, transposeHymn } from "../lib/transpose";
import TransposeControls from "./TransposeControls";

interface HymnDisplayProps {
  hymn: Hymn | null;
  offset: number;
  onUp: () => void;
  onDown: () => void;
  onReset: () => void;
}

export default function HymnDisplay({
  hymn,
  offset,
  onUp,
  onDown,
  onReset,
}: HymnDisplayProps) {
  const view = useMemo(
    () => (hymn ? transposeHymn(hymn, offset) : null),
    [hymn, offset]
  );

  if (!hymn || !view) {
    return (
      <section className="rounded-xl border border-slate-300 bg-white p-6 text-slate-600">
        Selecciona un himno para visualizarlo.
      </section>
    );
  }

  const tone = formatToneLabel(hymn.key, offset);

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm sm:p-6 ${
        hymn.valid ? "border-slate-300" : "border-red-600"
      }`}
      aria-labelledby="hymn-title"
    >
      <header className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-slate-200 pb-3">
        <span className="inline-block rounded-full bg-blue-700 px-3 py-0.5 text-sm font-bold text-white">
          Himno {hymn.number ?? "?"}
        </span>
        <h2 id="hymn-title" className="flex-1 text-xl font-semibold sm:text-2xl">
          {hymn.title || "(Sin título)"}
        </h2>
      </header>

      <div className="mb-3">
        <TransposeControls
          tone={tone}
          onUp={onUp}
          onDown={onDown}
          onReset={onReset}
        />
      </div>

      {!hymn.valid && hymn.issues.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-600 bg-red-50 px-4 py-2 text-red-800"
        >
          <strong>{hymn.issues[0]}</strong>{" "}
          <button
            type="button"
            className="font-bold underline underline-offset-2"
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
          </button>
        </div>
      )}

      <div className="overflow-x-auto font-mono text-[0.95rem] leading-relaxed">
        {view.segments.map((segment, i) => {
          if (segment.type === "chorus_start") {
            return (
              <p
                key={i}
                className="mt-2 mb-1 border-l-4 border-blue-300 pl-2 text-xs font-bold uppercase tracking-wide text-blue-700"
              >
                Coro
              </p>
            );
          }
          if (segment.type === "chorus_end") return null;
          if (segment.type === "blank") {
            return <div key={i} className="h-3" aria-hidden="true" />;
          }

          const chorusClass = segment.part === "chorus" ? " bg-blue-50" : "";

          if (segment.type === "chord") {
            const chords = segment.chords ?? [];
            const width = chords.reduce(
              (max, chord) => Math.max(max, chord.column + chord.text.length),
              0
            );
            return (
              <div key={i} className={"mb-0" + chorusClass}>
                <div
                  className="relative whitespace-nowrap font-bold text-red-700"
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
              className={"mb-0.5 whitespace-pre text-slate-900" + chorusClass}
            >
              {segment.text.length > 0 ? segment.text : "\u00A0"}
            </div>
          );
        })}
      </div>
    </article>
  );
}
