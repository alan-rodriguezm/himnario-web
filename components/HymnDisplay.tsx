"use client";

import type { Hymn } from "../lib/types";

interface HymnDisplayProps {
  hymn: Hymn | null;
}

export default function HymnDisplay({ hymn }: HymnDisplayProps) {
  if (!hymn) {
    return (
      <section className="rounded-xl border border-slate-300 bg-white p-6 text-slate-600">
        Selecciona una himnía para visualizarla.
      </section>
    );
  }

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm sm:p-6 ${
        hymn.valid ? "border-slate-300" : "border-red-600"
      }`}
      aria-labelledby="hymn-title"
    >
      <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-slate-200 pb-3">
        <span className="inline-block rounded-full bg-blue-700 px-3 py-0.5 text-sm font-bold text-white">
          Himno {hymn.number ?? "?"}
        </span>
        <h2 id="hymn-title" className="flex-1 text-xl font-semibold sm:text-2xl">
          {hymn.title || "(Sin título)"}
        </h2>
        {hymn.key && <span className="text-sm text-slate-600">Tono: {hymn.key}</span>}
      </header>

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
                  `Se ha detectado un problema con el número de la himnía: ${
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
        {hymn.segments.map((segment, i) => {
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
          const isChord = segment.type === "chord";
          return (
            <div
              key={i}
              className={
                (isChord
                  ? "whitespace-pre font-bold text-red-700"
                  : "mb-0.5 whitespace-pre text-slate-900") +
                (segment.part === "chorus" ? " bg-blue-50" : "")
              }
            >
              {segment.text.length > 0 ? segment.text : "\u00A0"}
            </div>
          );
        })}
      </div>
    </article>
  );
}
