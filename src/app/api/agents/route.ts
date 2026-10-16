import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const agents = await db.agent.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" }, include: { category: true } });
    return NextResponse.json(agents);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("admin_token")?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await request.json();
    const agent = await db.agent.create({ data: body });
    return NextResponse.json(agent, { status: 201 });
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
    const agent = await db.agent.update({ where: { id }, data });
    return NextResponse.json(agent);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
