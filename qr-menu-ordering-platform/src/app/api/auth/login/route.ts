import { NextRequest, NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { SignJWT } from "jose";

const JWT_SECRET = process.env.NEXTAUTH_SECRET;
if (!JWT_SECRET) {
  throw new Error("NEXTAUTH_SECRET environment variable is not set. See .env.example.");
}
const COOKIE_NAME = "chilli-session";
const COOKIE_MAX_AGE = 60 * 60 * 24; // 60 days

interface LoginBody {
  email: string;
  password: string;
  callbackUrl?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json() as LoginBody;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Verify credentials
    const user = await db.adminUser.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isValid = await compare(password, user.password);

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Build JWT token
    const secret = new TextEncoder().encode(JWT_SECRET);
    const token = await new SignJWT({ id: user.id, email: user.email, name: "Admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("24h")
      .sign(secret);

    // Return JSON response with Set-Cookie header
    const response = NextResponse.json(
      { success: true, userId: user.id }
    );

    // Set session cookie (httpOnly for cross-origin support)
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error("[AUTH LOGIN] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Login failed" },
      { status: 500 }
    );
  }
}