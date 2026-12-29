import Database from "better-sqlite3";

const CHARLIE_DB = "/mnt/charlie/clt-bd-intel/data/charlie.db";
const OWNER = "Alex Nieves";
const LOOKBACK_DAYS = 14;
const MAX_SIGNALS = 20;

export interface RawSignal {
  title: string;
  summary: string;
  url?: string;
  source?: string;
  topic?: string;
}

interface Row {
  why: "pursuit" | "network";
  company: string;
  tag: string;
  title: string;
  summary: string;
  link: string | null;
  source_name: string | null;
}

// Company news relevant to Alex, adapted from
// /mnt/charlie/clt-bd-intel/queries/consultant_articles.sql:
//   pursuit = company in one of his open pursuits (any strength)
//   network = company where he holds contacts, strength >= 0.5
// The "person" branch (news about individual connections) is left out on
// purpose: those rows have no summary, and a public post about a contact's
// news is not something to automate.
// Pursuit membership and contact counts are used only for selection and
// ordering. They are never passed to the post prompt, so BD context does
// not leak into a public post.
const QUERY = `
WITH open_pursuit_cos AS (
    SELECT DISTINCT company_id FROM pursuits
     WHERE status IN ('planned', 'requested', 'intro_made', 'met')
       AND (lead_owner = @owner OR holder = @owner
            OR id IN (SELECT pursuit_id FROM pursuit_people WHERE owner = @owner AND role IN ('lead', 'support')))
),
my_cos AS (
    SELECT DISTINCT company_id FROM connections
     WHERE owner = @owner AND company_id IS NOT NULL
)
SELECT CASE WHEN s.company_id IN (SELECT company_id FROM open_pursuit_cos) THEN 'pursuit' ELSE 'network' END AS why,
       c.name AS company, s.signal_type AS tag, MAX(s.strength) AS strength,
       s.title, s.summary, s.source_url AS link, s.source_name, MAX(s.signal_date) AS date
  FROM signals s JOIN companies c ON c.id = s.company_id
 WHERE s.signal_date >= date('now', '-' || @days || ' days')
   AND s.title IS NOT NULL AND s.summary IS NOT NULL AND trim(s.summary) <> ''
   AND (s.company_id IN (SELECT company_id FROM open_pursuit_cos)
        OR (s.company_id IN (SELECT company_id FROM my_cos) AND s.strength >= 0.5))
 GROUP BY s.company_id, lower(trim(s.title))
 ORDER BY CASE why WHEN 'pursuit' THEN 0 ELSE 1 END, date DESC, strength DESC
 LIMIT @limit
`;

export async function fetchSignals(_topics: string[]): Promise<RawSignal[]> {
  const db = new Database(CHARLIE_DB, { readonly: true });
  try {
    const rows = db
      .prepare(QUERY)
      .all({ owner: OWNER, days: LOOKBACK_DAYS, limit: MAX_SIGNALS }) as Row[];

    return rows.map((r) => ({
      title: r.title,
      summary: r.summary,
      url: r.link ?? undefined,
      source: r.source_name ?? undefined,
      topic: `${r.company} · ${r.tag.replace(/_/g, " ")}`,
    }));
  } finally {
    db.close();
  }
}
