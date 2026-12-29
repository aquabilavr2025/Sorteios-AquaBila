import { NextResponse, type NextRequest } from "next/server";
import { isRequestAuthenticated } from "@/lib/auth";
import { jsonError, NO_STORE_HEADERS, UNAUTHORIZED } from "@/lib/api";
import { getLiveDrawState } from "@/lib/github";
import { toPublicDraw } from "@/lib/draw";
import { SPIN_DURATION_MS } from "@/types/draw";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  if (!isRequestAuthenticated(request)) return UNAUTHORIZED();
  try {
    const state = await getLiveDrawState(true);
    const now = Date.now();
    return NextResponse.json({
      currentDraw: toPublicDraw(state.currentDraw, now),
      serverNow: new Date(now).toISOString(), durationMs: SPIN_DURATION_MS,
    }, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
