"use client";

import type { ToneLabel } from "../lib/transpose";

interface TransposeControlsProps {
  tone: ToneLabel;
  onUp: () => void;
  onDown: () => void;
  onReset: () => void;
  disabled?: boolean;
}

const baseButton =
  "inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50";

export default function TransposeControls({
  tone,
  onUp,
  onDown,
  onReset,
  disabled = false,
}: TransposeControlsProps) {
  return (
    <div
      role="group"
      aria-label="Controles de tonalidad"
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-sm text-slate-700" role="status" aria-live="polite">
        Tono: <strong>{tone.text}</strong>
      </span>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          aria-label="Bajar tonalidad"
          onClick={onDown}
          disabled={disabled}
          className={`${baseButton} border-blue-700 bg-white text-blue-700 hover:bg-blue-50`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M12 20l-7-8h4V4h6v8h4z" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Subir tonalidad"
          onClick={onUp}
          disabled={disabled}
          className={`${baseButton} border-blue-700 bg-blue-700 text-white hover:brightness-110`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M12 4l7 8h-4v8H9v-8H5z" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Restablecer tonalidad"
          onClick={onReset}
          disabled={disabled || tone.offset === 0}
          className={`${baseButton} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        >
          Restablecer
        </button>
      </div>
    </div>
  );
}
