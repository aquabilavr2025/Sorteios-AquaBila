const lisbonParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function toLisbonInput(timestamp: number): string {
  const parts = Object.fromEntries(lisbonParts.formatToParts(timestamp).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

// Resolve wall-clock input in Lisbon even when the administrator is abroad.
// Reject nonexistent DST times. For the repeated autumn hour, use the first occurrence.
export function fromLisbonInput(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error("Indica uma data e hora válidas.");
  const wall = Date.parse(value + ":00Z");
  if (!Number.isFinite(wall)) throw new Error("Indica uma data e hora válidas.");
  const offsets = new Set([-86400000, 0, 86400000].map((delta) => {
    const instant = wall + delta;
    return Date.parse(toLisbonInput(instant) + ":00Z") - Math.floor(instant / 60000) * 60000;
  }));
  const matches = [...offsets].map((offset) => wall - offset)
    .filter((instant) => toLisbonInput(instant) === value).sort((a, b) => a - b);
  if (!matches.length) throw new Error("Esta hora não existe no horário de Portugal continental. Escolhe outra hora.");
  return new Date(matches[0]).toISOString();
}

export function portugueseDateInput(value: string): string {
  const [date, time = ""] = value.split("T");
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}${time ? ` ${time}` : ""}` : "";
}

export function fromPortugueseInput(date: string, time: string): string {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error("Indica a data em DD/MM/AAAA e a hora em HH:mm.");
  }
  const [day, month, year] = date.split("/");
  return fromLisbonInput(`${year}-${month}-${day}T${time}`);
}

export function countdownParts(target: string, now: number): string[] {
  const seconds = Math.max(0, Math.ceil((Date.parse(target) - now) / 1000));
  const pad = (value: number) => String(value).padStart(2, "0");
  return [String(Math.floor(seconds / 86400)), pad(Math.floor(seconds / 3600) % 24),
    pad(Math.floor(seconds / 60) % 60), pad(seconds % 60)];
}
