import { NextRequest, NextResponse } from "next/server";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";

function loadFile(name: string): string {
  try {
    return readFileSync(join(process.cwd(), name), "utf8");
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  const { signal } = await req.json();

  const brief = loadFile("Alex_Nieves_Post_Writing_Brief.txt");
  const postTips = loadFile("linkedinPostTips.md");

  const prompt = `You are writing a LinkedIn post on behalf of Alex Nieves. Follow the brief below exactly.

--- WRITING BRIEF ---
${brief}

--- ADDITIONAL STYLE GUIDELINES ---
${postTips}

--- SIGNAL TO REACT TO ---
Title: ${signal.title}
Summary: ${signal.summary}
${signal.url ? `Source: ${signal.url}` : ""}
${signal.topic ? `Topic area: ${signal.topic}` : ""}

Write a LinkedIn post reacting to this signal from Alex's practitioner perspective. Connect it to his work where it fits naturally. If it doesn't connect, speak to what it means for enterprise technology buyers.

Requirements:
- 150 to 300 words
- No em-dashes
- No hype words, no engagement-bait closers
- State the point up front, don't wind up
- Concrete and practitioner-voiced
- 0 to 3 relevant hashtags at the end only
- Leave [METRIC] placeholders for any numbers you don't know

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
