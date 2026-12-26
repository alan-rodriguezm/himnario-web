"use client";

import { Button } from "@/components/ui/button";
import { useScreenWakeLock } from "@/lib/useScreenWakeLock";

export default function ScreenWakeLockButton() {
  const { supported, status, toggle } = useScreenWakeLock();

  if (!supported) {
    return (
      <p role="status" className="text-xs text-slate-300">
        Tu navegador no permite mantener la pantalla activa automáticamente.
      </p>
    );
  }

  const active = status === "active";

  return (
    <div className="flex flex-col gap-1 sm:items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-pressed={active}
        onClick={toggle}
        className={
          active
            ? "min-h-9 border-transparent bg-white text-slate-900 hover:bg-slate-200"
            : "min-h-9 border-slate-500 bg-transparent text-slate-100 hover:bg-white/10 hover:text-white"
        }
      >
        {active ? "Pantalla activa" : "Mantener pantalla activa"}
      </Button>
      {status === "error" && (
        <p role="status" className="text-xs text-slate-200">
          No se pudo mantener la pantalla activa en este navegador. Puedes seguir usando el himnario normalmente.
        </p>
      )}
    </div>
  );
}
