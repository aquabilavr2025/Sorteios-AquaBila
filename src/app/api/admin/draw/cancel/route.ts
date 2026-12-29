import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isRequestAuthenticated, isSameOriginMutation } from "@/lib/auth";
import { jsonError, FORBIDDEN, NO_STORE_HEADERS, UNAUTHORIZED } from "@/lib/api";
import { cancelDraw } from "@/lib/draw";
import { updateDrawState } from "@/lib/github";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) return FORBIDDEN();
  if (!isRequestAuthenticated(request)) return UNAUTHORIZED();
  const body = z.object({ drawId: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Identificador inválido." }, { status: 400, headers: NO_STORE_HEADERS });
  try {
    await updateDrawState((state) => cancelDraw(state, body.data.drawId), `Cancel draw ${body.data.drawId}`);
    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
