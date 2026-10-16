import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const steps = await db.processStep.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } });
    return NextResponse.json(steps);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("admin_token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const step = await db.processStep.create({ data: body });
    return NextResponse.json(step, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.cookies.get("admin_token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 });
    const step = await db.processStep.update({ where: { id }, data });
    return NextResponse.json(step);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
