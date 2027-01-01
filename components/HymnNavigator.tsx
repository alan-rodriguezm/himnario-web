"use client";

import HymnStepControls from "./HymnStepControls";
import type { Hymn } from "../lib/types";

interface HymnNavigatorProps {
  hymns: Hymn[];
  value: number | null;
  onNavigate: (number: number) => void;
}

export default function HymnNavigator({ hymns, value, onNavigate }: HymnNavigatorProps) {
  const navigable = hymns.filter(
    (h): h is Hymn & { number: number } =>
      typeof h.number === "number" && h.number >= 1
  );

  const index = navigable.findIndex((h) => h.number === value);
  const prev = index > 0 ? navigable[index - 1] : undefined;
  const next = index >= 0 && index < navigable.length - 1 ? navigable[index + 1] : undefined;

  return (
    <HymnStepControls
      onPrev={() => prev && onNavigate(prev.number)}
      onNext={() => next && onNavigate(next.number)}
      prevDisabled={!prev}
      nextDisabled={!next}
    />
  );
}
