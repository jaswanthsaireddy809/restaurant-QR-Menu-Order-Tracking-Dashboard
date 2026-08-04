import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// GET all menu items (admin view with category info)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await db.menuItem.findMany({
      orderBy: { sortOrder: "asc" },
      include: { category: { select: { id: true, name: true, emoji: true } } },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error("[MenuItems API] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch menu items" },
      { status: 500 }
    );
  }
}

// POST create menu item
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, price, categoryId, available } = body;

    if (!name?.trim() || !categoryId) {
      return NextResponse.json(
        { error: "Name and category are required" },
        { status: 400 }
      );
    }

    if (typeof price !== "number" || price < 0) {
      return NextResponse.json(
        { error: "Valid price is required" },
        { status: 400 }
      );
    }

    // Get max sortOrder in the category
    const maxItem = await db.menuItem.findFirst({
      where: { categoryId },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });

    const item = await db.menuItem.create({
      data: {
        name: name.trim(),
        description: description?.trim() || "",
        price,
        categoryId,
        available: available !== false,
        sortOrder: (maxItem?.sortOrder ?? -1) + 1,
      },
      include: { category: { select: { id: true, name: true, emoji: true } } },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("[MenuItems API] Create error:", error);
    return NextResponse.json(
      { error: "Failed to create menu item" },
      { status: 500 }
    );
  }
}