"use client";

import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ToneLabel } from "../lib/transpose";

interface TransposeControlsProps {
  tone: ToneLabel;
  onUp: () => void;
  onDown: () => void;
  onReset: () => void;
  disabled?: boolean;
}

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
      <span className="text-sm text-muted-foreground" role="status" aria-live="polite">
        Tono: <strong className="text-foreground">{tone.text}</strong>
      </span>

      <div className="ml-auto flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Bajar tonalidad"
          title="Bajar tonalidad"
          onClick={onDown}
          disabled={disabled}
        >
          <ArrowDown aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="default"
          size="icon"
          aria-label="Subir tonalidad"
          title="Subir tonalidad"
          onClick={onUp}
          disabled={disabled}
        >
          <ArrowUp aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Restablecer tonalidad"
          title="Restablecer tonalidad"
          onClick={onReset}
          disabled={disabled || tone.offset === 0}
        >
          <RotateCcw aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
