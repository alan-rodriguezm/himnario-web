"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface HymnStepControlsProps {
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}

export default function HymnStepControls({
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
}: HymnStepControlsProps) {
  return (
    <div role="group" aria-label="Navegación de himnos" className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Anterior"
        title="Anterior"
        onClick={onPrev}
        disabled={prevDisabled}
        className="h-9 w-9"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Siguiente"
        title="Siguiente"
        onClick={onNext}
        disabled={nextDisabled}
        className="h-9 w-9"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
