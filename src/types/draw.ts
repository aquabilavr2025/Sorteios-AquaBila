export const SPIN_DURATION_MS = 5_000;
export const MAX_ELIGIBLE_TICKETS = 10_000;
export const HISTORY_LIMIT = 10;

export type StoredStatus = "WAITING" | "SCHEDULED" | "SPINNING";
export type PublicStatus = StoredStatus | "COMPLETED";

export interface StoredDraw {
  id: string;
  name: string;
  minTicket: number;
  maxTicket: number;
  // Optional for compatibility with existing draws.json files.
  scheduledAt?: string | null;
  status: StoredStatus;
  winningNumber: number | null;
  startedAt: string | null;
  completedAt: string | null;
}

export interface DrawResult {
  id: string;
  name: string;
  minTicket: number;
  maxTicket: number;
  scheduledAt?: string | null;
  winningNumber: number;
  startedAt: string;
  completedAt: string;
}

export interface DrawState {
  currentDraw: StoredDraw | null;
  history: DrawResult[];
}

export interface PublicDraw extends Omit<StoredDraw, "status"> {
  status: PublicStatus;
}

export interface DrawResponse {
  currentDraw: PublicDraw | null;
  serverNow: string;
  durationMs: number;
}

export interface HistoryResponse {
  history: DrawResult[];
  serverNow: string;
}
