import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchSignals } from "@/lib/signals";

export async function GET() {
  const now = new Date();

  const fresh = await prisma.signal.findMany({
    where: { expiresAt: { gt: now }, rejected: false },
    orderBy: { fetchedAt: "desc" },
  });

  if (fresh.length > 0) return NextResponse.json(fresh);

  // Get rejected URLs so we don't re-surface them
  const rejected = await prisma.signal.findMany({
    where: { rejected: true },
    select: { url: true },
  });
  const rejectedUrls = new Set(rejected.map((s) => s.url).filter(Boolean));

  const prefs = await prisma.signalPreference.findMany({ where: { enabled: true } });
  const topics = prefs.map((p) => p.topic);
  const raw = await fetchSignals(topics);

  const expiry = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const created = await Promise.all(
    raw
      .filter((s) => !s.url || !rejectedUrls.has(s.url))
      .map((s) => prisma.signal.create({ data: { ...s, expiresAt: expiry } }))
  );

  return NextResponse.json(created);
}
