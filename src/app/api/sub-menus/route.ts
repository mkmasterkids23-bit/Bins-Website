import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { parentId, label, href, external, order } = body;

    if (!parentId || !label) {
      return NextResponse.json({ error: "Parent ID and label are required" }, { status: 400 });
    }

    const sub = await db.subMenuItem.create({
      data: { parentId, label, href: href || "#", external: external || false, order: order || 0 },
    });

    return NextResponse.json(sub, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create sub-menu" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, label, href, external, order } = body;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const sub = await db.subMenuItem.update({
      where: { id },
      data: { label, href, external, order },
    });

    return NextResponse.json(sub);
  } catch {
    return NextResponse.json({ error: "Failed to update sub-menu" }, { status: 500 });
  }
}
