import { NextResponse } from "next/server";
import {
  getUnsubscribeSigningKey,
  verifyMarketingUnsubscribeToken
} from "@/lib/persistence/marketing-unsubscribe-token";
import { withdrawMarketingConsent } from "@/lib/persistence/pilot-application-repository";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const key = getUnsubscribeSigningKey();
  if (!key) return NextResponse.json({ ok: false }, { status: 503, headers });

  const body: { token?: unknown } | null = await request.json().catch(() => null);
  const unsubscribeId = verifyMarketingUnsubscribeToken(body?.token, key);
  if (!unsubscribeId) return NextResponse.json({ ok: false }, { status: 400, headers });

  try {
    await withdrawMarketingConsent(unsubscribeId);
    return new NextResponse(null, { status: 204, headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers });
  }
}