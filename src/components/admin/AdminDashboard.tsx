"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, ClipboardCheck, ExternalLink, LoaderCircle, LogOut, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DrawWheel } from "@/components/draw/DrawWheel";
import { DrawStatus } from "@/components/draw/DrawStatus";
import { DrawHistory } from "@/components/draw/DrawHistory";
import { useDrawFeed, useDrawHistory } from "@/components/draw/useDrawFeed";
import { MAX_ELIGIBLE_TICKETS } from "@/types/draw";
import { formatTicket } from "@/lib/utils";

interface Draft { name: string; minTicket: string; maxTicket: string }

async function postJson(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data: { error?: string } = await response.json();
  if (!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
  return data;
}

export function AdminDashboard() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({ name: "", minTicket: "1", maxTicket: "600" });
  const prepareId = useRef<string | null>(null);
  const [busy, setBusy] = useState<"prepare" | "start" | "logout" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { draw, loading, error: readError, clockOffsetMs, refresh } = useDrawFeed();
  const { history, error: historyError, loading: historyLoading, refresh: refreshHistory } = useDrawHistory(draw?.status === "COMPLETED" ? draw.id : null);

  const isSpinning = draw?.status === "SPINNING";
  const canStart = draw?.status === "WAITING";

  function changeField(field: keyof Draft, value: string) {
    prepareId.current = null;
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  async function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || isSpinning) return;
    setError(null); setMessage(null); setBusy("prepare");
    if (!prepareId.current) prepareId.current = crypto.randomUUID();
    try {
      await postJson("/api/admin/draw/prepare", {
        id: prepareId.current, name: draft.name.trim(), minTicket: Number(draft.minTicket), maxTicket: Number(draft.maxTicket),
      });
      prepareId.current = null;
      setMessage("Sorteio preparado! Já está visível para os participantes.");
      await refresh();
      await refreshHistory();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível preparar o sorteio."); }
    finally { setBusy(null); }
  }

  async function start() {
    if (busy || !draw || !canStart) return;
    setError(null); setMessage(null); setBusy("start");
    try {
      await postJson("/api/admin/draw/start", { drawId: draw.id });
      setMessage("Sorteio iniciado. O resultado foi guardado com segurança.");
      await refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível iniciar o sorteio."); }
    finally { setBusy(null); }
  }

  async function logout() {
    setBusy("logout");
    try { await postJson("/api/admin/logout"); router.refresh(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível terminar a sessão."); setBusy(null); }
  }

  return (
    <main className="admin-main">
      <div className="admin-heading">
        <div><h1>Painel de sorteios</h1><p>Prepara e acompanha os sorteios AquaBila.</p></div>
        <div className="admin-actions">
          <Button asChild variant="outline" size="sm"><a href="/" target="_blank" rel="noreferrer">Página pública <ExternalLink size={15} /></a></Button>
          <Button variant="ghost" size="sm" onClick={() => void logout()} disabled={Boolean(busy)}><LogOut size={16} /> Sair</Button>
        </div>
      </div>
      {(error || readError) && <div role="alert" className="admin-alert error"><CircleAlert size={18} /> {error || readError}</div>}
      {message && <div role="status" className="admin-alert success"><CheckCircle2 size={18} /> {message}</div>}
      <div className="admin-grid">
        <div className="admin-stack">
          <section className="admin-panel">
            <h2>Preparar sorteio</h2>
            <p className="panel-description">Define o nome e o intervalo de tickets.</p>
            <form className="admin-form" onSubmit={prepare}>
              <div><Label htmlFor="draw-name">Nome do sorteio</Label><Input id="draw-name" required maxLength={100} placeholder="Ex.: Sorteio de Natal" value={draft.name} onChange={(event) => changeField("name", event.target.value)} disabled={Boolean(isSpinning || busy)} /></div>
              <div className="ticket-fields">
                <div><Label htmlFor="min-ticket">Ticket inicial</Label><Input id="min-ticket" type="number" min={1} max={2_000_000_000} step={1} required value={draft.minTicket} onChange={(event) => changeField("minTicket", event.target.value)} disabled={Boolean(isSpinning || busy)} /></div>
                <div><Label htmlFor="max-ticket">Ticket final</Label><Input id="max-ticket" type="number" min={1} max={2_000_000_000} step={1} required value={draft.maxTicket} onChange={(event) => changeField("maxTicket", event.target.value)} disabled={Boolean(isSpinning || busy)} /></div>
              </div>
              <p className="field-note">Até {formatTicket(MAX_ELIGIBLE_TICKETS)} tickets, incluindo os dois limites.</p>
              <Button type="submit" size="lg" disabled={Boolean(isSpinning || busy)}>{busy === "prepare" ? <LoaderCircle size={17} className="animate-spin" /> : <ClipboardCheck size={17} />} {busy === "prepare" ? "A preparar..." : "Preparar sorteio"}</Button>
              {isSpinning && <p className="field-note">Aguarda pelo fim do sorteio em curso.</p>}
            </form>
          </section>
          <section className="admin-panel">
            <h2>Iniciar sorteio</h2>
            <p className="panel-description">{draw ? draw.name : "Ainda não existe um sorteio preparado."}</p>
            {draw && <p className="field-note">Tickets {formatTicket(draw.minTicket)} a {formatTicket(draw.maxTicket)}</p>}
            <Button size="lg" disabled={!canStart || Boolean(busy) || loading} onClick={() => void start()}><Play size={17} /> {busy === "start" ? "A iniciar..." : isSpinning ? "Sorteio em curso" : "Iniciar sorteio"}</Button>
          </section>
        </div>
        <section className="admin-panel preview-panel">
          <h2>Vista pública</h2>
          <p className="panel-description">Acompanha a roda dos participantes.</p>
          <div className="admin-wheel"><DrawWheel compact draw={draw} clockOffsetMs={clockOffsetMs} /></div>
          <DrawStatus draw={draw} />
        </section>
      </div>
      <section className="admin-history"><DrawHistory history={history} loading={historyLoading} error={historyError} compact /></section>
    </main>
  );
}
