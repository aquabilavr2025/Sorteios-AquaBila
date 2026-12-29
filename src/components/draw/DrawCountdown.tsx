"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/draw-time";

export function DrawCountdown({ scheduledAt, clockOffsetMs = 0 }: {
  scheduledAt: string; clockOffsetMs?: number;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, []);
  const parts = now === null ? ["–", "–", "–", "–"] : countdownParts(scheduledAt, now + clockOffsetMs);
  return (
    <div className="countdown" aria-label="Tempo até ao sorteio">
      <span className="countdown-label">Tempo até ao sorteio</span>
      <div className="countdown-units" aria-hidden="true">
        {parts.map((part, index) => (
          <div className="countdown-unit" key={index}>
            <strong>{part}</strong><span>{["Dias", "Horas", "Min", "Seg"][index]}</span>
          </div>
        ))}
      </div>
      <span className="sr-only">O sorteio começa automaticamente à hora marcada.</span>
    </div>
  );
}
