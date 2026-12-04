import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// POST /api/autopost/toggle — enable or disable auto-post
export async function POST(req: NextRequest) {
  const { enabled } = await req.json();
  const profile = await prisma.userProfile.upsert({
    where: { id: 1 },
    create: { id: 1, autoPostEnabled: enabled },
    update: { autoPostEnabled: enabled },
  });
  return NextResponse.json({ autoPostEnabled: profile.autoPostEnabled });
}
