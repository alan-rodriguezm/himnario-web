"use client";

import { Monitor, MonitorOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
      className={cn(
        "size-9 shrink-0",
        active
          ? "border-transparent bg-header-foreground text-header hover:bg-header-foreground/80 hover:text-header"
          : "border-header-foreground/40 bg-transparent text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground"
      )}
    >
      {active ? (
        <Monitor aria-hidden="true" />
      ) : (
        <MonitorOff aria-hidden="true" />
      )}
    </Button>
  );
}
