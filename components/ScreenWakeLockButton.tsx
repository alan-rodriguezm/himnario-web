"use client";

import { Button } from "@/components/ui/button";
import { useScreenWakeLock } from "@/lib/useScreenWakeLock";

export default function ScreenWakeLockButton() {
  const { supported, status, toggle } = useScreenWakeLock();

  if (!supported) {
    return (
      <p role="status" className="text-xs text-slate-700">
        Tu navegador no permite mantener la pantalla activa automáticamente.
      </p>
    );
  }

  const active = status === "active";

  return (
    <div className="flex flex-col gap-1 sm:items-end">
      <Button
        type="button"
        variant={active ? "default" : "outline"}
        size="sm"
        aria-pressed={active}
        onClick={toggle}
        className="min-h-9 w-full sm:w-auto"
      >
        {active ? "Pantalla activa" : "Mantener pantalla activa"}
      </Button>
      {status === "error" && (
        <p role="status" className="text-xs text-slate-700">
          No se pudo mantener la pantalla activa en este navegador. Puedes seguir usando el himnario normalmente.
        </p>
      )}
    </div>
  );
}
