import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "fs";
import { join } from "path";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function loadPostTips(): string {
  try {
    return readFileSync(join(process.cwd(), "linkedinPostTips.md"), "utf8");
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not set" }, { status: 500 });
  }

  const { signal, profile } = await req.json();
  const postTips = loadPostTips();

  const systemPrompt = `You write LinkedIn posts for ${profile?.displayName || "an SEI consultant"}.

About them:
- Role: ${profile?.role || "Solutions Architect / Consultant"}
- Industry: ${profile?.industry || "Enterprise IT Consulting"}
- Bio: ${profile?.bio || "SEI consultant helping enterprise clients with technology strategy and implementation"}
- Tone: ${profile?.postingTone || "professional"}

SEI (Systems Evolution Inc.) is a technology consulting firm. Posts should position the author as a knowledgeable consultant who can help clients navigate these market developments — subtly selling consulting capability without hard selling.

LinkedIn writing guidelines to follow strictly:
${postTips}

Write a post that:
1. Speaks to the signal/article with a consultant's perspective — what does this mean for enterprise clients?
2. Shows expertise without being a press release recap
3. Invites engagement with a genuine question or observation, not a rhetorical hook
4. Is 150–300 words max
5. No em-dashes, no emojis, no hashtags
6. Sounds like a real person, not marketing copy
7. Does not start with "I" — vary the opening

Return only the post text, nothing else.`;

  const userPrompt = `Write a LinkedIn post reacting to this signal:

Title: ${signal.title}
Summary: ${signal.summary}
${signal.url ? `Source: ${signal.url}` : ""}
${signal.topic ? `Topic area: ${signal.topic}` : ""}`;

  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 600,
    messages: [{ role: "user", content: userPrompt }],
    system: systemPrompt,
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  return NextResponse.json({ content: text });
}
