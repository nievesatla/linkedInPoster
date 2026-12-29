import { spawn } from "child_process";
import { mkdtempSync, writeFileSync, openSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

// After a post goes live on LinkedIn, add it to the carousel on Alex's
// website (scripts/publish-to-website.sh pushes it to the site's main
// branch). Runs in the background so publishing isn't held up; the script
// reports success or failure on Telegram and logs to website-sync.log.

export function linkedInPostUrl(urn: string): string {
  return `https://www.linkedin.com/feed/update/${urn}/`;
}

function localDate(d: Date): string {
  // en-CA formats as YYYY-MM-DD
  return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

export function publishToWebsite(urn: string, text: string, postedAt: Date): void {
  if (!urn) return;
  const dir = mkdtempSync(join(tmpdir(), "li-post-"));
  const textFile = join(dir, "text.txt");
  writeFileSync(textFile, text, "utf8");

  const root = process.cwd();
  const log = openSync(join(root, "website-sync.log"), "a");
  const child = spawn(
    "bash",
    [join(root, "scripts/publish-to-website.sh"), linkedInPostUrl(urn), localDate(postedAt), textFile],
    { cwd: root, detached: true, stdio: ["ignore", log, log], env: process.env }
  );
  child.unref();
}
