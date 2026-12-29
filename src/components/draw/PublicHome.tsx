"use client";

import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/Brand";
import { DrawWheel } from "@/components/draw/DrawWheel";
import { DrawCountdown } from "@/components/draw/DrawCountdown";
import { DrawHistory } from "@/components/draw/DrawHistory";
import { OceanDecor } from "@/components/draw/OceanDecor";
import { useDrawFeed, useDrawHistory } from "@/components/draw/useDrawFeed";
import { publicDrawLabel } from "@/lib/public-draw";
import { formatDatePortugal } from "@/lib/utils";

export function PublicHome() {
  const { draw, loading, error, clockOffsetMs } = useDrawFeed();
  const { history, loading: historyLoading, error: historyError } =
    useDrawHistory(draw?.status === "COMPLETED" ? draw.id : null);

  return (
    <div className="public-page">
      <header className="site-header">
        <div className="site-header-inner">
          <Brand />
          <a className="shop-link" href="https://www.aquabilavr.com/" target="_blank" rel="noopener noreferrer">
            Visitar website <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </header>
      <main>
        <section className="wheel-stage" aria-labelledby="draw-title">
          <OceanDecor completedAt={draw?.status === "COMPLETED" ? draw.completedAt : null} />
          <div className="wheel-content">
            <p className="wheel-caption" role="status">
              {error ? "Não foi possível atualizar o sorteio." : loading ? "A carregar o sorteio…" : publicDrawLabel(draw)}
              {!error && !loading && draw?.status === "COMPLETED" && draw.completedAt && (
                <time dateTime={draw.completedAt}>· {formatDatePortugal(draw.completedAt)} · Portugal</time>
              )}
            </p>
            <h1 id="draw-title">{draw?.name || "Sorteio AquaBila"}</h1>
            <DrawWheel draw={draw} clockOffsetMs={clockOffsetMs} />
            {draw?.status === "SCHEDULED" && draw.scheduledAt && (
              <>
                <DrawCountdown scheduledAt={draw.scheduledAt} clockOffsetMs={clockOffsetMs} />
                <p className="scheduled-date">{formatDatePortugal(draw.scheduledAt)} · Portugal</p>
              </>
            )}
          </div>
        </section>
        <div className="public-history">
          <DrawHistory history={history} loading={historyLoading} error={historyError} />
        </div>
      </main>
    </div>
  );
}
