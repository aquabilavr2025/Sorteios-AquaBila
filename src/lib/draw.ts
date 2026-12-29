import { randomInt } from "node:crypto";
import {
  HISTORY_LIMIT, MAX_ELIGIBLE_TICKETS, SPIN_DURATION_MS,
  type DrawResult, type DrawState, type PublicDraw, type StoredDraw,
} from "../types/draw.ts";

export class DrawConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DrawConflictError";
  }
}

export function validateTicketRange(minTicket: number, maxTicket: number): void {
  if (
    !Number.isSafeInteger(minTicket) || !Number.isSafeInteger(maxTicket) ||
    minTicket < 1 || maxTicket < minTicket || maxTicket > 2_000_000_000 ||
    maxTicket - minTicket + 1 > MAX_ELIGIBLE_TICKETS
  ) {
    throw new Error(`O intervalo tem de conter entre 1 e ${MAX_ELIGIBLE_TICKETS} tickets positivos.`);
  }
}

export function validateScheduledAt(value: string, now = Date.now()): void {
  const time = Date.parse(value);
  if (!Number.isFinite(time) || time < now) {
    throw new Error("Indica uma data do sorteio igual ou posterior à hora atual.");
  }
}

export function effectiveStatus(draw: StoredDraw, now = Date.now()): PublicDraw["status"] {
  if (draw.status !== "SPINNING") return draw.status;
  if (!draw.completedAt) throw new Error("Sorteio iniciado sem data de conclusão.");
  return now >= Date.parse(draw.completedAt) ? "COMPLETED" : "SPINNING";
}

export function toPublicDraw(draw: StoredDraw | null, now = Date.now()): PublicDraw | null {
  if (!draw) return null;
  const status = effectiveStatus(draw, now);
  return { ...draw, status, winningNumber: status === "COMPLETED" ? draw.winningNumber : null };
}

export function filterHistory(history: DrawResult[], now = Date.now()): DrawResult[] {
  return history.filter((item) => {
    const date = Date.parse(item.completedAt);
    return Number.isFinite(date) && date <= now;
  }).sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)).slice(0, HISTORY_LIMIT);
}

export function prepareDraw(
  state: DrawState,
  config: { id: string; name: string; minTicket: number; maxTicket: number; scheduledAt: string },
  now = Date.now(),
): DrawState {
  const name = config.name.trim();
  if (!name || name.length > 100) throw new Error("Indica um nome com até 100 caracteres.");
  validateTicketRange(config.minTicket, config.maxTicket);
  const current = state.currentDraw;
  if (current?.id === config.id) {
    if (current.name !== name || current.minTicket !== config.minTicket ||
      current.maxTicket !== config.maxTicket || current.scheduledAt !== config.scheduledAt) {
      throw new DrawConflictError("Esta referência já pertence a outro sorteio.");
    }
    return state;
  }
  validateScheduledAt(config.scheduledAt, now);
  if (current && effectiveStatus(current, now) !== "COMPLETED") {
    throw new DrawConflictError("Já existe um sorteio ativo. Cancela-o antes de criar outro.");
  }
  return {
    ...state,
    currentDraw: {
      id: config.id, name, minTicket: config.minTicket, maxTicket: config.maxTicket,
      scheduledAt: config.scheduledAt, status: "WAITING",
      winningNumber: null, startedAt: null, completedAt: null,
    },
  };
}

function beginSpin(
  state: DrawState, startedAtMs: number,
  selectWinner: (min: number, maxExclusive: number) => number,
): DrawState {
  const current = state.currentDraw!;
  validateTicketRange(current.minTicket, current.maxTicket);
  const winner = selectWinner(current.minTicket, current.maxTicket + 1);
  if (!Number.isInteger(winner) || winner < current.minTicket || winner > current.maxTicket) {
    throw new Error("Falha na geração segura do número vencedor.");
  }
  const startedAt = new Date(startedAtMs).toISOString();
  const completedAt = new Date(startedAtMs + SPIN_DURATION_MS).toISOString();
  const started: StoredDraw = { ...current, status: "SPINNING", winningNumber: winner, startedAt, completedAt };
  const result: DrawResult = {
    id: started.id, name: started.name, minTicket: started.minTicket, maxTicket: started.maxTicket,
    scheduledAt: started.scheduledAt, winningNumber: winner, startedAt, completedAt,
  };
  return { currentDraw: started, history: [result, ...state.history.filter((item) => item.id !== result.id)] };
}

export function advanceDraw(
  state: DrawState, now = Date.now(),
  selectWinner: (min: number, maxExclusive: number) => number = randomInt,
): DrawState {
  const current = state.currentDraw;
  if (!current || current.status !== "SCHEDULED" || !current.scheduledAt) return state;
  const due = Date.parse(current.scheduledAt);
  if (!Number.isFinite(due)) throw new Error("Data do sorteio inválida.");
  if (now < due) return state;
  // Use the scheduled instant so every viewer shares the same timeline.
  return beginSpin(state, due, selectWinner);
}

export function startDraw(
  state: DrawState, drawId: string, now = Date.now(),
  selectWinner: (min: number, maxExclusive: number) => number = randomInt,
): DrawState {
  const current = state.currentDraw;
  if (!current || current.id !== drawId) throw new DrawConflictError("O sorteio foi substituído. Atualiza a página.");
  if (current.status === "SPINNING") return state;
  if (current.status === "SCHEDULED") return advanceDraw(state, now, selectWinner);
  if (!current.scheduledAt) throw new DrawConflictError("Define a data do sorteio primeiro.");
  const scheduled = Date.parse(current.scheduledAt);
  if (!Number.isFinite(scheduled)) throw new DrawConflictError("Data do sorteio inválida.");
  validateScheduledAt(current.scheduledAt, now);
  return advanceDraw({ ...state, currentDraw: { ...current, status: "SCHEDULED" } }, now, selectWinner);
}

export function rescheduleDraw(state: DrawState, id: string, scheduledAt: string, now = Date.now()): DrawState {
  validateScheduledAt(scheduledAt, now);
  const current = state.currentDraw;
  if (!current || current.id !== id || current.status === "SPINNING" ||
    (current.status === "SCHEDULED" && Date.parse(current.scheduledAt || "") <= now)) {
    throw new DrawConflictError("Já não é possível alterar este sorteio.");
  }
  return { ...state, currentDraw: { ...current, scheduledAt } };
}

export function cancelDraw(state: DrawState, id: string, now = Date.now()): DrawState {
  const current = state.currentDraw;
  if (!current || current.id !== id || current.status === "SPINNING" ||
    (current.status === "SCHEDULED" && Date.parse(current.scheduledAt || "") <= now)) {
    throw new DrawConflictError("Já não é possível cancelar este sorteio.");
  }
  return { ...state, currentDraw: null };
}
