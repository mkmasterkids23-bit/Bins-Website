import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const downloads = await db.download.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } });
    return NextResponse.json(downloads);
  } catch {
    return NextResponse.json({ error: "Failed to fetch downloads" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const title = formData.get("title") as string;
    const description = formData.get("description") as string || "";
    const file = formData.get("file") as File;

    if (!title || !file) {
      return NextResponse.json({ error: "Title and file are required" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "downloads");
    await mkdir(uploadDir, { recursive: true });

    const ext = path.extname(file.name);
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const filePath = path.join(uploadDir, safeName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const download = await db.download.create({
      data: {
        title,
        description,
        fileName: file.name,
        filePath: `/uploads/downloads/${safeName}`,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        fileType: file.type || ext.replace(".", ""),
      },
    });

    return NextResponse.json(download, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
