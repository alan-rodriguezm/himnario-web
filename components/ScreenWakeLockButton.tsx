"use client";

import { Monitor, MonitorOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useScreenWakeLock } from "@/lib/useScreenWakeLock";

export default function ScreenWakeLockButton() {
  const { supported, status, toggle } = useScreenWakeLock();

  const active = status === "active";
  const label = !supported
    ? "Pantalla activa no disponible en este navegador"
    : active
      ? "Desactivar mantener pantalla activa"
      : "Mantener pantalla activa";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-pressed={active}
      aria-label={label}
      title={label}
      disabled={!supported}
      onClick={toggle}
      className={
        active
          ? "h-9 w-9 shrink-0 border-transparent bg-white text-slate-900 hover:bg-slate-200"
          : "h-9 w-9 shrink-0 border-slate-500 bg-transparent text-slate-100 hover:bg-white/10 hover:text-white"
      }
    >
      {active ? (
        <Monitor className="h-4 w-4" aria-hidden="true" />
      ) : (
        <MonitorOff className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  );
}
