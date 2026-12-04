import { NextResponse } from "next/server";
import { buildAuthUrl } from "@/lib/linkedin";

// GET /api/auth/linkedin — kick off OAuth flow
export async function GET() {
  const state = crypto.randomUUID();
  const url = buildAuthUrl(state);
  return NextResponse.redirect(url);
}
