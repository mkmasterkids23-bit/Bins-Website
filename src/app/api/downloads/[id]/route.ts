import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { unlink } from "fs/promises";
import path from "path";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const permanent = request.headers.get("X-Permanent") === "true";
    if (permanent) {
      const download = await db.download.findUnique({ where: { id } });
      if (download) {
        const filePath = path.join(process.cwd(), "public", download.filePath);
        await unlink(filePath).catch(() => {});
      }
      await db.download.delete({ where: { id } });
    } else {
      await db.download.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const item = await db.download.update({ where: { id }, data: { deletedAt: null } });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to restore" }, { status: 500 });
  }
}
