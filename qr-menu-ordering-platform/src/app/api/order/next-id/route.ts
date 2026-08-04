import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { type } = await request.json();

    if (type !== "dine_in" && type !== "delivery" && type !== "takeaway") {
      return NextResponse.json(
        { error: "Invalid order type. Must be 'dine_in', 'delivery', or 'takeaway'." },
        { status: 400 }
      );
    }

    // Atomically increment the counter and return the new value
    const counter = await db.counter.update({
      where: { key: type },
      data: { value: { increment: 1 } },
    });

    const nextNumber = counter.value;

    // Build the order ID: D-1 for dine-in | DLV-1 for delivery | TK-1 for takeaway
    const prefixMap: Record<string, string> = {
      dine_in: "D",
      delivery: "DLV",
      takeaway: "TK",
    };
    const orderId = `${prefixMap[type]}-${nextNumber}`;

    return NextResponse.json({ orderId, number: nextNumber });
  } catch (error) {
    console.error("[Next Order ID] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate order ID" },
      { status: 500 }
    );
  }
}