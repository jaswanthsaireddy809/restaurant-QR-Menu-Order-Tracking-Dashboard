import { NextRequest, NextResponse } from "next/server";

const N8N_WEBHOOK_URL =
  "https://reddy3.app.n8n.cloud/webhook/53a0040d-1db9-4e1f-99c4-223ebe4d57fa";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    console.log("[Order Webhook] Sending order:", JSON.stringify(body, null, 2));

    // Forward the order payload to n8n webhook
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.error(
        "[Order Webhook] n8n responded with status:",
        response.status,
        response.statusText
      );
      return NextResponse.json(
        { success: false, message: "Webhook delivery failed" },
        { status: 502 }
      );
    }

    const responseData = await response.text();
    console.log("[Order Webhook] n8n response:", responseData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Order Webhook] Error:", error);
    return NextResponse.json(
      { success: false, message: "Webhook error" },
      { status: 500 }
    );
  }
}