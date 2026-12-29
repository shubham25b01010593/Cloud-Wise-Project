import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req, { params }) {
  const { id } = await params;
  const item = await prisma.scenario.findUnique({ where: { id } });
  return item ? NextResponse.json(item) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
