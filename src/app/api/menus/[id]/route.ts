import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const permanent = request.headers.get("X-Permanent") === "true";
    if (permanent) {
      await db.subMenuItem.deleteMany({ where: { parentId: id } });
      await db.menuItem.delete({ where: { id } });
    } else {
      await db.subMenuItem.updateMany({ where: { parentId: id }, data: { deletedAt: new Date() } });
      await db.menuItem.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const item = await db.menuItem.update({ where: { id }, data: { deletedAt: null } });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to restore" }, { status: 500 });
  }
}
