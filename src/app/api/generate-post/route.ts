import { NextRequest, NextResponse } from "next/server";
import { spawnSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

// Model used for drafting. The writing skill asks for several silent
// red-pen rounds, so this needs a stronger model than Haiku.
const MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 180_000;
// systemd's PATH doesn't include ~/.local/bin, so use the full path.
const CLAUDE_BIN = process.env.CLAUDE_BIN || "/home/claude-telegram/.local/bin/claude";
const SYSTEM_PROMPT =
  "You are a ghostwriter drafting LinkedIn posts for one person. Follow the instructions in the user message exactly and return only the post text.";

function loadFile(name: string): string {
  try {
    return readFileSync(join(process.cwd(), name), "utf8");
  } catch {
    return "";
  }
}

// The writing skill lives in ./writing (git-ignored: the voice profile and
// samples are personal). It is the basis for every post.
function loadWritingSkill(): string {
  const parts: [string, string][] = [
    ["WRITING SKILL", "writing/SKILL.md"],
    ["AI PATTERN CATALOG", "writing/references/patterns.md"],
    ["ALEX'S VOICE PROFILE", "writing/references/voice-profile.md"],
  ];
  return parts
    .map(([label, file]) => {
      const text = loadFile(file);
      return text ? `--- ${label} ---\n${text}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

export async function POST(req: NextRequest) {
  const { signal, take } = await req.json();
  const myTake = typeof take === "string" ? take.trim() : "";

  const skill = loadWritingSkill();
  const brief = loadFile("Alex_Nieves_Post_Writing_Brief.txt");

  const stance = myTake
    ? `Alex's take, in his own words (raw notes or dictation):
"""
${myTake}
"""
Build the post around this take. It is the point of the post. Keep his position and his reasons; clean up the wording, but do not add arguments he did not make and do not soften his stance.`
    : `Alex has not written his take yet. Form the opinion he would most plausibly hold, based on the brief (his work, his themes, his stated views). Pick one clear position and commit to it. Do not sit on the fence.`;

  const prompt = `You are drafting a LinkedIn post for Alex Nieves. Use the writing skill below in Draft mode, in Alex's voice from his voice profile. The brief tells you who he is and what he writes about.

${skill}

--- ALEX'S POST WRITING BRIEF ---
${brief}

--- THE NEWS ---
Title: ${signal.title}
Summary: ${signal.summary}
${signal.url ? `Source: ${signal.url}` : ""}
${signal.topic ? `Topic area: ${signal.topic}` : ""}

--- HIS POSITION ---
${stance}

--- WHAT THE POST IS ---
An opinion post: Alex's view on this news, as a practitioner who ships AI inside enterprises. The news is the prompt, not the subject. Summarize it in at most one or two sentences so readers have context; spend the rest on what he thinks and why.

Shape:
- Open with his opinion, stated plainly, in the first line or two. No windup, no news recap first.
- Back it up with reasoning from his own work (delivery, governance, clients' real constraints). Use only details the brief supports. If a number would help and you do not have it, write [METRIC].
- End when the point is made. No question to the audience, no engagement bait, no summary line.

Rules:
- 120 to 250 words.
- Follow the skill's rule priority, attack list, and final pass. Run at least 3 silent red-pen rounds before answering.
- Never name or hint at any client, prospect, or deal. Talk about the company in the news only as public news.
- No em dashes, en dashes, or spaced hyphens. No "bottom line". No emojis.
- 0 to 3 relevant hashtags, at the very end only.

Return only the final post text.`;

  const result = spawnSync(
    CLAUDE_BIN,
    [
      "-p",
      "--model", MODEL,
      "--tools", "",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--system-prompt", SYSTEM_PROMPT,
    ],
    {
      // Run outside /mnt so the CLI doesn't pick up /mnt/CLAUDE.md (the
      // Jarvis persona) or this repo's CLAUDE.md as context.
      cwd: tmpdir(),
      input: prompt,
      encoding: "utf8",
      timeout: TIMEOUT_MS,
    }
  );

  if (result.status !== 0) {
    const detail =
      result.error?.message ||
      result.stderr?.trim() ||
      result.stdout?.trim() ||
      `claude CLI failed (status ${result.status}, signal ${result.signal})`;
    return NextResponse.json({ error: detail }, { status: 500 });
  }

  return NextResponse.json({ content: result.stdout.trim() });
}
