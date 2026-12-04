import { NextRequest, NextResponse } from "next/server";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";

function loadPostTips(): string {
  try {
    return readFileSync(join(process.cwd(), "linkedinPostTips.md"), "utf8");
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const { signal, profile } = await req.json();
  const postTips = loadPostTips();

  const prompt = `You write LinkedIn posts for ${profile?.displayName || "an SEI consultant"}.

About them:
- Role: ${profile?.role || "Solutions Architect / Consultant"}
- Industry: ${profile?.industry || "Enterprise IT Consulting"}
- Bio: ${profile?.bio || "SEI consultant helping enterprise clients with technology strategy and implementation"}
- Tone: ${profile?.postingTone || "professional"}

SEI (Systems Evolution Inc.) is a technology consulting firm. Posts should position the author as a knowledgeable consultant who can help clients navigate these market developments — subtly selling consulting capability without hard selling.

LinkedIn writing guidelines:
${postTips}

Write a LinkedIn post reacting to this signal:

Title: ${signal.title}
Summary: ${signal.summary}
${signal.url ? `Source: ${signal.url}` : ""}
${signal.topic ? `Topic area: ${signal.topic}` : ""}

Requirements:
- 150–300 words max
- No em-dashes, no emojis, no hashtags
- Sounds like a real person, not marketing copy
- Do not start with "I"
- Invite genuine engagement, not a rhetorical hook
- Show consulting expertise without being a press release recap

Return only the post text, nothing else.`;

  const result = spawnSync(
    "claude",
    ["-p", "--model", "claude-haiku-4-5-20251001", "--tools", "", "--strict-mcp-config"],
    {
      input: prompt,
      encoding: "utf8",
      timeout: 60000,
    }
  );

  if (result.status !== 0) {
    const detail = result.stderr?.trim() || result.stdout?.trim() || "claude CLI failed";
    return NextResponse.json({ error: detail }, { status: 500 });
  }

  return NextResponse.json({ content: result.stdout.trim() });
}
