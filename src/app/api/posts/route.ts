import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createPost } from "@/lib/linkedin";
import { publishToWebsite } from "@/lib/website";

// GET /api/posts — list recent posts
export async function GET() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { signal: { select: { title: true, topic: true } } },
  });
  return NextResponse.json(posts);
}

// POST /api/posts — save draft or publish immediately
export async function POST(req: NextRequest) {
  const { signalId, content, linkUrl, publish } = await req.json();

  const post = await prisma.post.create({
    data: {
      signalId: signalId ?? null,
      content,
      linkUrl: linkUrl ?? null,
      status: publish ? "queued" : "draft",
    },
  });

  if (!publish) return NextResponse.json(post);

  // Publish to LinkedIn
  const account = await prisma.linkedInAccount.findUnique({ where: { id: 1 } });
  if (!account) {
    return NextResponse.json({ error: "LinkedIn account not connected" }, { status: 400 });
  }
  if (account.expiresAt < new Date()) {
    return NextResponse.json({ error: "LinkedIn token expired — reconnect" }, { status: 401 });
  }

  try {
    const authorUrn = `urn:li:person:${account.linkedInId}`;
    const { id: linkedInPostId } = await createPost(account.accessToken, authorUrn, {
      text: content,
      linkUrl: linkUrl ?? undefined,
    });

    const updated = await prisma.post.update({
      where: { id: post.id },
      data: { status: "posted", linkedInPostId, postedAt: new Date() },
    });
    // Add it to the LinkedIn carousel on alexnieves (background job)
    try {
      publishToWebsite(linkedInPostId, content, updated.postedAt ?? new Date());
    } catch (e) {
      console.error("website sync failed to start:", e);
    }
    return NextResponse.json(updated);
  } catch (err) {
    await prisma.post.update({
      where: { id: post.id },
      data: { status: "failed", errorMsg: String(err) },
    });
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
