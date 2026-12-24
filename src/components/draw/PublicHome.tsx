"use client";

import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/Brand";
import { DrawWheel } from "@/components/draw/DrawWheel";
import { useDrawFeed } from "@/components/draw/useDrawFeed";
import { publicDrawLabel } from "@/lib/public-draw";

export function PublicHome() {
  const { draw, loading, error, clockOffsetMs } = useDrawFeed();

  return (
    <div className="public-page">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <a className="shop-link" href="https://www.aquabilavr.com/" target="_blank" rel="noopener noreferrer">
            Visitar loja <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </header>
      <main className="wheel-stage">
        <section className="wheel-content" aria-labelledby="draw-title">
          <h1 id="draw-title">{draw?.name || "Sorteio AquaBila"}</h1>
          <p className="wheel-caption" role="status">{error ? "Não foi possível atualizar o sorteio." : loading ? "A carregar o sorteio…" : publicDrawLabel(draw)}</p>
          <DrawWheel draw={draw} clockOffsetMs={clockOffsetMs} />
        </section>
      </main>
    </div>
  );
}
