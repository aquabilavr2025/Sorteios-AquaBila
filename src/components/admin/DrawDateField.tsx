"use client";

import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { portugueseDateInput } from "@/lib/draw-time";

function formatDigits(value: string, separator: string, lengths: number[]) {
  const digits = value.replace(/\D/g, "").slice(0, lengths.reduce((sum, length) => sum + length, 0));
  const parts: string[] = [];
  let offset = 0;
  for (const length of lengths) {
    if (offset >= digits.length) break;
    parts.push(digits.slice(offset, offset + length));
    offset += length;
  }
  return parts.join(separator);
}

export function DrawDateField({ initial = "", disabled = false, required = true }: {
  initial?: string; disabled?: boolean; required?: boolean;
}) {
  const [date, setDate] = useState(() => portugueseDateInput(initial).split(" ")[0]);
  const [fallback, setFallback] = useState(false);
  const calendar = useRef<HTMLInputElement>(null);

  function openCalendar() {
    try {
      if (!calendar.current?.showPicker) throw new Error();
      calendar.current.showPicker();
    } catch { setFallback(true); }
  }

  return (
    <div>
      <div className="date-fields">
        <div>
          <Label htmlFor="draw-day">Data do sorteio</Label>
          <div className="date-entry">
            <Input id="draw-day" name="day" placeholder="DD/MM/AAAA" inputMode="numeric"
              pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" required={required} disabled={disabled}
              value={date} onChange={(event) => setDate(formatDigits(event.target.value, "/", [2, 2, 4]))} />
            <button type="button" className="calendar-button" disabled={disabled}
              aria-label="Escolher data no calendário" onClick={openCalendar}><CalendarDays size={19} /></button>
            <input ref={calendar} type="date" tabIndex={fallback ? 0 : -1} aria-hidden={!fallback}
              aria-label="Data no calendário" disabled={disabled}
              className={fallback ? "calendar-fallback" : "calendar-hidden"}
              value={/^\d{2}\/\d{2}\/\d{4}$/.test(date) ? date.split("/").reverse().join("-") : ""}
              onChange={(event) => {
                setDate(event.target.value.split("-").reverse().join("/"));
                setFallback(false);
              }} />
          </div>
        </div>
        <div>
          <Label htmlFor="draw-time">Hora</Label>
          <Input id="draw-time" name="time" placeholder="HH:mm" inputMode="numeric"
            pattern="[0-9]{2}:[0-9]{2}" defaultValue={initial.split("T")[1] || ""}
            onChange={(event) => { event.currentTarget.value = formatDigits(event.currentTarget.value, ":", [2, 2]); }}
            required={required} disabled={disabled} />
        </div>
      </div>
    </div>
  );
}
