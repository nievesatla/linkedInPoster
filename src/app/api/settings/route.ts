import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET /api/settings — returns user profile + signal prefs + LinkedIn account status
export async function GET() {
  const [profile, account] = await Promise.all([
    prisma.userProfile.findUnique({
      where: { id: 1 },
      include: { signalPreferences: true },
    }),
    prisma.linkedInAccount.findUnique({ where: { id: 1 } }),
  ]);

  return NextResponse.json({
    profile,
    linkedIn: account
      ? {
          name: account.name,
          headline: account.headline,
          avatarUrl: account.avatarUrl,
          connected: true,
          expired: account.expiresAt < new Date(),
        }
      : { connected: false },
  });
}

// PATCH /api/settings — update profile or auto-post toggle
export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { signalPreferences, ...profileFields } = body;

  const profile = await prisma.userProfile.upsert({
    where: { id: 1 },
    create: { id: 1, ...profileFields },
    update: profileFields,
  });

  if (signalPreferences) {
    // Replace all prefs
    await prisma.signalPreference.deleteMany({ where: { userId: 1 } });
    if (signalPreferences.length > 0) {
      await prisma.signalPreference.createMany({
        data: signalPreferences.map((p: { topic: string; keywords: string; enabled?: boolean }) => ({
          userId: 1,
          topic: p.topic,
          keywords: p.keywords,
          enabled: p.enabled ?? true,
        })),
      });
    }
  }

  return NextResponse.json(profile);
}
