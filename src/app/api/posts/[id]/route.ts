import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createPost } from "@/lib/linkedin";

// PATCH /api/posts/:id — update content or publish a draft
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const postId = parseInt(id);

  if (body.publish) {
    const account = await prisma.linkedInAccount.findUnique({ where: { id: 1 } });
    if (!account) return NextResponse.json({ error: "LinkedIn not connected" }, { status: 400 });
    if (account.expiresAt < new Date()) return NextResponse.json({ error: "Token expired" }, { status: 401 });

    const post = await prisma.post.update({
      where: { id: postId },
      data: { content: body.content ?? undefined, status: "queued" },
    });

    try {
      const { id: linkedInPostId } = await createPost(
        account.accessToken,
        `urn:li:person:${account.linkedInId}`,
        { text: post.content, linkUrl: post.linkUrl ?? undefined }
      );
      return NextResponse.json(
        await prisma.post.update({
          where: { id: postId },
          data: { status: "posted", linkedInPostId, postedAt: new Date() },
        })
      );
    } catch (err) {
      return NextResponse.json(
        await prisma.post.update({
          where: { id: postId },
          data: { status: "failed", errorMsg: String(err) },
        }),
        { status: 500 }
      );
    }
  }

  // Just update content
  const updated = await prisma.post.update({
    where: { id: postId },
    data: { content: body.content },
  });
  return NextResponse.json(updated);
}

// DELETE /api/posts/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.post.delete({ where: { id: parseInt(id) } });
  return NextResponse.json({ ok: true });
}
