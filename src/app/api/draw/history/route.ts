import { NextResponse } from "next/server";
import { getLiveDrawState } from "@/lib/github";
import { filterHistory } from "@/lib/draw";
import { jsonError, NO_STORE_HEADERS } from "@/lib/api";
import type { HistoryResponse } from "@/types/draw";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getLiveDrawState();
    const now = Date.now();
    const payload: HistoryResponse = {
      history: filterHistory(state.history, now),
      serverNow: new Date(now).toISOString(),
    };
    return NextResponse.json(payload, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
