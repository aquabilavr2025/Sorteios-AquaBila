import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isRequestAuthenticated, isSameOriginMutation } from "@/lib/auth";
import { jsonError, FORBIDDEN, NO_STORE_HEADERS, UNAUTHORIZED } from "@/lib/api";
import { advanceDraw, rescheduleDraw, toPublicDraw } from "@/lib/draw";
import { updateDrawState } from "@/lib/github";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) return FORBIDDEN();
  if (!isRequestAuthenticated(request)) return UNAUTHORIZED();
  const body = z.object({ drawId: z.uuid(), scheduledAt: z.iso.datetime({ offset: true }).optional(), startNow: z.boolean().optional() })
    .refine((input) => Boolean(input.scheduledAt) !== Boolean(input.startNow))
    .safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Data ou identificador inválido." }, { status: 400, headers: NO_STORE_HEADERS });
  try {
    const state = await updateDrawState((state) => {
      const now = Date.now();
      const changed = rescheduleDraw(state, body.data.drawId,
        body.data.startNow ? new Date(now).toISOString() : body.data.scheduledAt!, now);
      return advanceDraw(changed, now);
    }, `Reschedule draw ${body.data.drawId}`);
    return NextResponse.json({ currentDraw: toPublicDraw(state.currentDraw) }, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
