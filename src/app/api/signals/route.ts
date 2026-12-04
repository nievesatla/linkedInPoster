import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchSignals } from "@/lib/signals";

// GET /api/signals — returns unexpired signals, refreshing if stale
export async function GET() {
  const now = new Date();
  const fresh = await prisma.signal.findMany({
    where: { expiresAt: { gt: now } },
    orderBy: { fetchedAt: "desc" },
  });

  if (fresh.length > 0) return NextResponse.json(fresh);

  // Fetch new signals
  const prefs = await prisma.signalPreference.findMany({ where: { enabled: true } });
  const topics = prefs.map((p) => p.topic);
  const raw = await fetchSignals(topics);

  const expiry = new Date(now.getTime() + 4 * 60 * 60 * 1000); // 4 hours
  const created = await Promise.all(
    raw.map((s) =>
      prisma.signal.create({
        data: { ...s, expiresAt: expiry },
      })
    )
  );

  return NextResponse.json(created);
}
