import { NextResponse } from "next/server";
import { getLiveDrawState } from "@/lib/github";
import { toPublicDraw } from "@/lib/draw";
import { jsonError, NO_STORE_HEADERS } from "@/lib/api";
import { SPIN_DURATION_MS, type DrawResponse } from "@/types/draw";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getLiveDrawState();
    const now = Date.now();
    const payload: DrawResponse = {
      currentDraw: state.currentDraw?.status === "WAITING" ? null : toPublicDraw(state.currentDraw, now),
      durationMs: SPIN_DURATION_MS,
      serverNow: new Date(now).toISOString(),
    };
    return NextResponse.json(payload, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
