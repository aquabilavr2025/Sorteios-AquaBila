"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, CircleAlert, ExternalLink, LoaderCircle, LogOut, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DrawWheel } from "@/components/draw/DrawWheel";
import { DrawCountdown } from "@/components/draw/DrawCountdown";
import { DrawStatus } from "@/components/draw/DrawStatus";
import { DrawHistory } from "@/components/draw/DrawHistory";
import { useDrawFeed, useDrawHistory } from "@/components/draw/useDrawFeed";
import { MAX_ELIGIBLE_TICKETS } from "@/types/draw";
import { formatDatePortugal, formatTicket } from "@/lib/utils";
import { fromLisbonInput, toLisbonInput } from "@/lib/draw-time";

interface Draft { name: string; minTicket: string; maxTicket: string; date: string }

async function postJson(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data: { error?: string } = await response.json();
  if (!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
}

export function AdminDashboard() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({ name: "", minTicket: "1", maxTicket: "600", date: "" });
  const prepareId = useRef<string | null>(null);
  const [startNow, setStartNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editNow, setEditNow] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const { draw, loading, error: readError, clockOffsetMs, refresh } = useDrawFeed(true);
  const { history, error: historyError, loading: historyLoading, refresh: refreshHistory } =
    useDrawHistory(draw?.status === "COMPLETED" ? draw.id : null);
  const active = draw?.status === "SCHEDULED" || draw?.status === "SPINNING" || draw?.status === "WAITING";
  const editable = draw?.status === "SCHEDULED" || draw?.status === "WAITING";

  function changeField(field: keyof Draft, value: string) {
    prepareId.current = null;
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  async function run(action: () => Promise<void>, success: string) {
    if (busy) return;
    setError(null); setMessage(null); setBusy(true);
    try {
      await action();
      setMessage(success);
      await refresh();
      await refreshHistory();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível concluir a operação.");
      // A network failure may occur after a successful write.
      await refresh().catch(() => undefined);
    } finally { setBusy(false); }
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await run(async () => {
      const scheduledAt = startNow ? undefined : fromLisbonInput(draft.date);
      if (scheduledAt && Date.parse(scheduledAt) < Date.now() + clockOffsetMs) throw new Error("Escolhe uma data futura para o sorteio.");
      if (!prepareId.current) prepareId.current = crypto.randomUUID();
      await postJson("/api/admin/draw/prepare", {
        id: prepareId.current, name: draft.name.trim(), minTicket: Number(draft.minTicket),
        maxTicket: Number(draft.maxTicket), ...(startNow ? { startNow: true } : { scheduledAt }),
      });
      prepareId.current = null;
      setStartNow(false);
      setDraft((previous) => ({ ...previous, name: "", date: "" }));
    }, "Sorteio iniciado. A contagem decrescente está ativa.");
  }

  async function reschedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draw || editingDate === null) return;
    await run(async () => {
      await postJson("/api/admin/draw/reschedule", { drawId: draw.id, ...(editNow ? { startNow: true } : { scheduledAt: fromLisbonInput(editingDate) }) });
      setEditingDate(null);
    }, "Data do sorteio atualizada.");
  }

  async function cancel() {
    if (!draw) return;
    await run(async () => {
      await postJson("/api/admin/draw/cancel", { drawId: draw.id });
      setConfirmCancel(false); setEditingDate(null);
    }, "Sorteio cancelado.");
  }

  async function logout() {
    await run(async () => {
      await postJson("/api/admin/logout");
      router.refresh();
    }, "Sessão terminada.");
  }

  return (
    <main className="admin-main">
      <div className="admin-heading">
        <div><h1>Painel de sorteios</h1><p>Cria e acompanha os sorteios AquaBila.</p></div>
        <div className="admin-actions">
          <Button asChild variant="outline" size="sm"><a href="/" target="_blank" rel="noreferrer">Página pública <ExternalLink size={15} /></a></Button>
          <Button variant="ghost" size="sm" onClick={() => void logout()} disabled={busy}><LogOut size={16} /> Sair</Button>
        </div>
      </div>
      {(error || readError) && <div role="alert" className="admin-alert error"><CircleAlert size={18} /> {error || readError}</div>}
      {message && <div role="status" className="admin-alert success"><CheckCircle2 size={18} /> {message}</div>}
      <div className={`admin-grid${active ? " has-active" : ""}`}>
        {!active && <section className="admin-panel">
          <h2>Criar sorteio</h2>
          <p className="panel-description">Define os tickets e a data para iniciar a contagem decrescente.</p>
          <form className="admin-form" onSubmit={create}>
            <div><Label htmlFor="draw-name">Nome do sorteio</Label><Input id="draw-name" required maxLength={100} placeholder="Ex.: Sorteio de Natal" value={draft.name} onChange={(event) => changeField("name", event.target.value)} disabled={Boolean(active || busy || loading)} /></div>
            <div className="ticket-fields">
              <div><Label htmlFor="min-ticket">Ticket min</Label><Input id="min-ticket" type="number" min={1} max={2_000_000_000} step={1} required value={draft.minTicket} onChange={(event) => changeField("minTicket", event.target.value)} disabled={Boolean(active || busy || loading)} /></div>
              <div><Label htmlFor="max-ticket">Ticket max</Label><Input id="max-ticket" type="number" min={1} max={2_000_000_000} step={1} required value={draft.maxTicket} onChange={(event) => changeField("maxTicket", event.target.value)} disabled={Boolean(active || busy || loading)} /></div>
            </div>
            <p className="field-note">Até {formatTicket(MAX_ELIGIBLE_TICKETS)} tickets, incluindo os limites.</p>
            <div><Label htmlFor="draw-date">Data do sorteio</Label><Input id="draw-date" type="datetime-local" required={!startNow} value={draft.date} onChange={(event) => changeField("date", event.target.value)} disabled={Boolean(active || busy || loading || startNow)} />
              <div className="date-options"><p className="field-note">Hora de Lisboa.</p>
                <label className="now-option"><input type="checkbox" checked={startNow} onChange={(event) => { prepareId.current = null; setStartNow(event.target.checked); }} /> Iniciar agora</label>
              </div></div>
            <Button type="submit" size="lg" disabled={Boolean(active || busy || loading)}>{busy ? <LoaderCircle size={17} className="animate-spin" /> : <Play size={17} />} Iniciar sorteio</Button>
          </form>
        </section>}
        <section className="admin-panel current-panel">
          <h2>Sorteio atual</h2>
          {!draw ? <p className="panel-description">{loading ? "A carregar…" : "Ainda não existe um sorteio ativo."}</p> : (
            <>
              <div className="current-details">
                <span className="status-pill">{draw.status === "SCHEDULED" ? "Agendado" : draw.status === "SPINNING" ? "Em direto" : draw.status === "COMPLETED" ? "Concluído" : "Por iniciar"}</span>
                <h3>{draw.name}</h3>
                <p className="field-note">Tickets {formatTicket(draw.minTicket)} a {formatTicket(draw.maxTicket)}</p>
                {draw.scheduledAt && <p className="scheduled-date"><CalendarClock size={16} aria-hidden="true" /> {formatDatePortugal(draw.scheduledAt)} · Lisboa</p>}
              </div>
              {draw.status === "SCHEDULED" && draw.scheduledAt && <DrawCountdown scheduledAt={draw.scheduledAt} clockOffsetMs={clockOffsetMs} />}
              {draw.status === "SPINNING" || draw.status === "COMPLETED" ? (
                <div className="admin-wheel"><DrawWheel compact draw={draw} clockOffsetMs={clockOffsetMs} /></div>
              ) : null}
              {draw.status === "COMPLETED" && <DrawStatus draw={draw} />}
              {editable && (
                <div className="current-actions">
                  {editingDate === null && !confirmCancel && <>
                    <Button variant="outline" onClick={() => { setEditNow(false); setEditingDate(draw.scheduledAt ? toLisbonInput(Date.parse(draw.scheduledAt)) : ""); }} disabled={busy}>Alterar data</Button>
                    <Button variant="destructive" onClick={() => setConfirmCancel(true)} disabled={busy}><X size={16} /> Cancelar sorteio</Button>
                    {draw.status === "WAITING" && draw.scheduledAt && <Button onClick={() => void run(() => postJson("/api/admin/draw/start", { drawId: draw.id }), "Sorteio iniciado.")} disabled={busy}>Iniciar sorteio</Button>}
                  </>}
                  {editingDate !== null && <form className="admin-form inline-form" onSubmit={reschedule}>
                    <div><Label htmlFor="new-date">Nova data do sorteio</Label><Input id="new-date" type="datetime-local" required={!editNow} disabled={editNow} value={editingDate} onChange={(event) => setEditingDate(event.target.value)} /><div className="date-options"><p className="field-note">Hora de Lisboa.</p>
                      <label className="now-option"><input type="checkbox" checked={editNow} onChange={(event) => setEditNow(event.target.checked)} /> Iniciar agora</label>
                    </div></div>
                    <div className="current-actions"><Button type="submit" disabled={busy}>Guardar data</Button><Button type="button" variant="ghost" onClick={() => setEditingDate(null)}>Voltar</Button></div>
                  </form>}
                  {confirmCancel && <div className="cancel-confirm">
                    <p>Cancelar este sorteio? O agendamento será removido.</p>
                    <div className="current-actions"><Button variant="destructive" onClick={() => void cancel()} disabled={busy}>Confirmar cancelamento</Button><Button variant="ghost" onClick={() => setConfirmCancel(false)}>Voltar</Button></div>
                  </div>}
                </div>
              )}
            </>
          )}
        </section>
      </div>
      <section className="admin-history"><DrawHistory history={history} loading={historyLoading} error={historyError} compact /></section>
    </main>
  );
}
