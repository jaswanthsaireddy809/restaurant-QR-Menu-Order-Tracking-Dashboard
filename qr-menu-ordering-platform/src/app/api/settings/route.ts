import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Public endpoint to read settings (no auth required)
// Only exposes specific safe keys
export async function GET() {
  try {
    const settings = await db.setting.findMany({
      where: { key: { in: ["takeaway_enabled", "dine_in_enabled", "delivery_enabled"] } },
    });
    const map: Record<string, string> = {};
    for (const s of settings) {
      map[s.key] = s.value;
    }
    return NextResponse.json(map);
  } catch (error) {
    console.error("[Public Settings API] Error:", error);
    return NextResponse.json({}, { status: 200 });
  }
}