"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Sparkles, Waves } from "lucide-react";
import { SPIN_DURATION_MS, type PublicDraw } from "@/types/draw";
import { formatTicket } from "@/lib/utils";

function displayTicket(id: string, step: number, min: number, max: number) {
  let hash = step;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return min + hash % (max - min + 1);
}

export function DrawWheel({ draw, clockOffsetMs = 0, compact = false }: {
  draw: PublicDraw | null; clockOffsetMs?: number; compact?: boolean;
}) {
  const disc = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ id: string; ticket: number | null; progress: number } | null>(null);
  const { id, status, startedAt, minTicket, maxTicket } = draw || {};

  useEffect(() => {
    if (status !== "SPINNING" || !id || !startedAt || minTicket === undefined || maxTicket === undefined) return;
    const element = disc.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0;
    let lastStep = -1;
    function animate() {
      const elapsed = Math.max(0, Date.now() + clockOffsetMs - Date.parse(startedAt!));
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      const step = Math.floor(elapsed / (reduced.matches ? 250 : 95));
      const eased = progress - Math.sin(Math.PI * 2 * progress) / (Math.PI * 2);
      if (element) element.style.transform = reduced.matches ? "" : `rotate(${eased * 3240}deg)`;
      if (step !== lastStep || progress === 1) {
        setFrame({ id: id!, ticket: reduced.matches ? null : displayTicket(id!, step, minTicket!, maxTicket!), progress });
        lastStep = step;
      }
      if (progress < 1) request = window.requestAnimationFrame(animate);
    }
    request = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(request);
      if (element) element.style.transform = "";
    };
  }, [status, id, startedAt, minTicket, maxTicket, clockOffsetMs]);

  const complete = status === "COMPLETED";
  const spinning = status === "SPINNING";
  const live = spinning && frame?.id === id ? frame : null;
  const text = complete && draw?.winningNumber != null ? formatTicket(draw.winningNumber)
    : spinning ? live?.ticket != null && live.progress < 1 ? formatTicket(live.ticket) : "···" : "?";

  return (
    <div className="flex w-full flex-col items-center justify-center">
      <div className={`relative flex aspect-square items-center justify-center ${compact ? "w-[min(100%,270px)]" : "w-[min(100%,360px)]"}`}>
        <div className="pointer-events-none absolute inset-[-8%] rounded-full bg-[radial-gradient(circle,rgba(32,209,187,.12)_0%,transparent_70%)]" />
        <div className="absolute inset-0 rounded-full border border-teal-100 bg-teal-50/55 p-[7px] shadow-[0_5px_40px_-20px_rgba(4,113,116,.2)]">
          <div ref={disc} className={`wheel-disc relative h-full w-full rounded-full ${spinning ? "" : "waiting-breathe"}`} />
        </div>
        <div className="absolute -top-1.5 z-30 wheel-pointer" aria-hidden="true" />
        <div className={`absolute z-10 flex aspect-square w-[54%] flex-col items-center justify-center rounded-full border-[7px] border-white bg-white text-center shadow-[0_7px_45px_rgba(2,36,61,.22)] ${compact ? "gap-1" : "gap-2"}`}>
          <span className="flex size-9 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            {complete ? <CircleCheck size={21} /> : <Waves size={21} />}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[.23em] text-slate-400">
            {complete ? "Vencedor" : spinning ? "A sortear" : "Boa sorte!"}
          </span>
          <strong
            style={text.length > 5 ? { fontSize: Math.max(16, (compact ? 110 : 150) / text.length) } : undefined}
            className={`font-black tabular-nums tracking-[-.06em] ${compact ? "text-[38px]" : "text-[clamp(40px,7vw,56px)]"} ${complete ? "text-teal-600" : "text-ocean-900"}`}
          >{text}</strong>
          {complete && <Sparkles size={15} className="text-amber-400" aria-hidden="true" />}
        </div>
      </div>
      {spinning && (
        <div className="mt-7 w-[min(100%,280px)]">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{live?.progress === 1 ? "A confirmar resultado..." : "A roda está a girar"}</span>
            <span>{Math.round((live?.progress || 0) * 100)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div style={{ width: `${(live?.progress || 0) * 100}%` }} className="h-full rounded-full bg-teal-500" />
          </div>
        </div>
      )}
    </div>
  );
}
