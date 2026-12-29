import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { jsonError, NO_STORE_HEADERS } from "@/lib/api";
import { getLiveDrawState } from "@/lib/github";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const received = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret || ""}`);
  if (!secret || received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: "Pedido não autorizado." }, { status: 401, headers: NO_STORE_HEADERS });
  }
  try {
    await getLiveDrawState(true);
    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) { return jsonError(error); }
}
