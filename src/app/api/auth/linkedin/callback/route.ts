import { NextRequest, NextResponse } from "next/server";
import { exchangeCode, getProfile } from "@/lib/linkedin";
import { prisma } from "@/lib/db";

// GET /api/auth/linkedin/callback — LinkedIn redirects here after user approves
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002";

  if (error) {
    return NextResponse.redirect(`${appUrl}/?auth_error=${error}`);
  }
  if (!code) {
    return NextResponse.redirect(`${appUrl}/?auth_error=missing_code`);
  }

  try {
    const tokens = await exchangeCode(code);
    const profile = await getProfile(tokens.access_token);

    await prisma.linkedInAccount.upsert({
      where: { id: 1 },
      create: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? null,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        linkedInId: profile.sub,
        name: profile.name,
        headline: (profile as { headline?: string }).headline ?? null,
        avatarUrl: profile.picture ?? null,
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? null,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        name: profile.name,
        headline: (profile as { headline?: string }).headline ?? null,
        avatarUrl: profile.picture ?? null,
      },
    });

    return NextResponse.redirect(`${appUrl}/?auth=success`);
  } catch (err) {
    console.error("LinkedIn auth error:", err);
    return NextResponse.redirect(`${appUrl}/?auth_error=token_exchange_failed`);
  }
}
