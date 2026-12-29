import { NextResponse } from "next/server";
import { calculateCloudWise } from "@/lib/calculator";
export async function POST(req) {
  try {
    const body = await req.json();
    return NextResponse.json(calculateCloudWise(body, body.vmSize || "medium"));
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
