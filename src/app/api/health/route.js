import { NextResponse } from "next/server";
export async function GET() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || process.env.NEXT_PUBLIC_COMMIT_SHA || "dev";
  return NextResponse.json({ roll_no: process.env.NEXT_PUBLIC_ROLL_NO || "2300320100147", problem: 2, commit });
}
