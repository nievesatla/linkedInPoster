import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// PATCH /api/signals/:id — { rejected: true } to dismiss a signal permanently
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const signal = await prisma.signal.update({
    where: { id: parseInt(id) },
    data: { rejected: body.rejected ?? true },
  });
  return NextResponse.json(signal);
}
