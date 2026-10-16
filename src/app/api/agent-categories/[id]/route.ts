import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const category = await db.agentCategory.findUnique({
      where: { id },
      include: { agents: { where: { deletedAt: null }, orderBy: { order: "asc" } } },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Agent category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get("admin_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const category = await db.agentCategory.update({
      where: { id },
      data: body,
    });

    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const permanent = request.headers.get("X-Permanent") === "true";
    if (permanent) {
      await db.agent.deleteMany({ where: { categoryId: id } });
      await db.agentCategory.delete({ where: { id } });
    } else {
      await db.agent.updateMany({ where: { categoryId: id }, data: { deletedAt: new Date() } });
      await db.agentCategory.update({ where: { id }, data: { deletedAt: new Date() } });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = await db.agentCategory.update({ where: { id }, data: { deletedAt: null } });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to restore" }, { status: 500 });
  }
}
