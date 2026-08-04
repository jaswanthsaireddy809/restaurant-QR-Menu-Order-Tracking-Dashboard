import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    console.log("[TEST-AUTH] Fetching session...");
    const session = await getServerSession(authOptions);
    console.log("[TEST-AUTH] Session result:", JSON.stringify(session));
    return NextResponse.json({ session: !!session, timestamp: Date.now() });
  } catch (e) {
    console.error("[TEST-AUTH] Error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
