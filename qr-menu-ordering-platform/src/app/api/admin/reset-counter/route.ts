import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { key } = body;

    if (!key || !["dine_in", "delivery", "takeaway"].includes(key)) {
      return NextResponse.json(
        { error: "Invalid counter key" },
        { status: 400 }
      );
    }

    const counter = await db.counter.update({
      where: { key },
      data: { value: 0 },
    });

    return NextResponse.json({
      success: true,
      message: `Counter "${key}" reset to 0`,
      counter,
    });
  } catch (error) {
    console.error("[Reset Counter API] Error:", error);
    return NextResponse.json(
      { error: "Failed to reset counter" },
      { status: 500 }
    );
  }
}