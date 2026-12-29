"use client";

import { useEffect, useState } from "react";

function Fish() {
  return (
    <svg viewBox="0 0 120 64" fill="none" aria-hidden="true">
      <path d="M25 32C42 5 78 7 96 32 77 57 42 57 25 32Z" fill="currentColor" />
      <path d="M28 32 3 12l6 20-6 20 25-20Z" fill="currentColor" />
      <path d="m48 15 13-13 13 13M51 49l14 12 9-13" fill="currentColor" />
      <path d="M47 22c8 5 8 15 0 21M57 18c8 8 8 22 0 29" stroke="#fff" strokeOpacity=".52" strokeWidth="2.5" />
      <circle cx="82" cy="27" r="3.5" fill="#103f58" />
      <circle cx="83" cy="26" r="1" fill="white" />
    </svg>
  );
}

function Burst({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="-60 -60 120 120" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 18})`}>
          <path d={i % 2 ? "M0 -17 Q-3 -32 0 -43" : "M0 -13 Q-3 -34 0 -51"}
            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cy={i % 2 ? -49 : -57} r="2" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

function Fireworks({ completedAt }: { completedAt: string | null }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!completedAt) return;
    const remaining = 6000 - (Date.now() - Date.parse(completedAt));
    if (remaining <= 0 || !Number.isFinite(remaining)) return;
    const show = window.setTimeout(() => setVisible(true), 0);
    const hide = window.setTimeout(() => setVisible(false), remaining);
    return () => { window.clearTimeout(show); window.clearTimeout(hide); };
  }, [completedAt]);
  return visible ? (
    <div className="fireworks" aria-hidden="true">
      <Burst className="burst burst-one" />
      <Burst className="burst burst-two" />
      <Burst className="burst burst-three" />
    </div>
  ) : null;
}

export function OceanDecor({ completedAt }: { completedAt: string | null }) {
  return (
    <div className="ocean-decor" aria-hidden="true">
      <div className="water-line water-line-left" />
      <div className="water-line water-line-right" />
      <div className="flying-fish fish-one"><Fish /></div>
      <div className="flying-fish fish-two"><Fish /></div>
      <div className="flying-fish fish-three"><Fish /></div>
      <Fireworks key={completedAt || "none"} completedAt={completedAt} />
    </div>
  );
}
