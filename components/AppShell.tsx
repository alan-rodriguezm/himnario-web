"use client";

import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { Button } from "@/components/ui/button";

interface AppShellProps {
  sidebar: React.ReactNode;
  children: React.ReactNode;
}

export default function AppShell({ sidebar, children }: AppShellProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      {open && (
        <aside
          aria-label="Barra lateral del himnario"
          className="w-full shrink-0 rounded-md border border-slate-200 bg-white lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:w-72 lg:overflow-y-auto"
        >
          {sidebar}
        </aside>
      )}

      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={open ? "Ocultar barra lateral" : "Mostrar barra lateral"}
        aria-expanded={open}
        title={open ? "Ocultar barra lateral" : "Mostrar barra lateral"}
        onClick={() => setOpen((current) => !current)}
        className="h-8 w-8 shrink-0 self-start border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
      >
        {open ? (
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        ) : (
          <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
