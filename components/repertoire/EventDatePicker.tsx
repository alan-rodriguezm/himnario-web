"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface EventDatePickerProps {
  id?: string;
  /** Fecha en formato ISO yyyy-MM-dd. */
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
}

export default function EventDatePicker({ id, value, onChange, disabled }: EventDatePickerProps) {
  const selected = value ? parseISODate(value) : undefined;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          data-date={value}
          className={cn("w-full justify-start text-left font-normal", !value && "text-muted-foreground")}
        >
          <CalendarIcon data-icon="inline-start" aria-hidden="true" />
          {value ? format(selected as Date, "PPP", { locale: es }) : "Selecciona una fecha"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={es}
          {...(selected ? { selected, defaultMonth: selected } : {})}
          onSelect={(date) => {
            if (date) onChange(toISODate(date));
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
