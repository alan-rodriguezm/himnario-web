"use client";

import { useState } from "react";
import { PanelLeftOpen } from "lucide-react";

import { Button } from "@/components/ui/button";

interface AppShellProps {
  sidebar: (controls: { onCollapse: () => void }) => React.ReactNode;
  children: React.ReactNode;
}

export default function AppShell({ sidebar, children }: AppShellProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      {open ? (
        <aside
          aria-label="Barra lateral"
          className="w-full shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white lg:sticky lg:top-4 lg:w-72"
        >
          <div className="lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            {sidebar({ onCollapse: () => setOpen(false) })}
          </div>
        </aside>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Mostrar barra lateral"
          aria-expanded={open}
          title="Mostrar barra lateral"
          onClick={() => setOpen(true)}
          className="h-9 w-9 shrink-0 self-start border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
        >
          <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
