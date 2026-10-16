import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const items = await db.menuItem.findMany({
      where: { deletedAt: null },
      include: { children: { where: { deletedAt: null }, orderBy: { order: "asc" } } },
      orderBy: { order: "asc" },
    });
    return NextResponse.json(items);
  } catch {
    return NextResponse.json({ error: "Failed to fetch menus" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { label, href, external, order, children } = body;

    if (!label) {
      return NextResponse.json({ error: "Label is required" }, { status: 400 });
    }

    const item = await db.menuItem.create({
      data: {
        label,
        href: href || "#",
        external: external || false,
        order: order || 0,
        children: children && children.length > 0 ? {
          create: children.map((c: { label: string; href: string; external?: boolean; order?: number }) => ({
            label: c.label,
            href: c.href || "#",
            external: c.external || false,
            order: c.order || 0,
          })),
        } : undefined,
      },
      include: { children: true },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create menu item" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, label, href, external, order } = body;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const item = await db.menuItem.update({
      where: { id },
      data: { label, href, external, order },
      include: { children: { orderBy: { order: "asc" } } },
    });

    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to update menu item" }, { status: 500 });
  }
}
