import Database from "better-sqlite3";
import path from "path";

const CHARLIE_DB = "/mnt/charlie/clt-bd-intel/data/charlie.db";

export interface RawSignal {
  title: string;
  summary: string;
  url?: string;
  source?: string;
  topic?: string;
}

interface CharlieSignalRow {
  title: string | null;
  summary: string | null;
  source_url: string | null;
  source_name: string | null;
  signal_type: string;
  signal_date: string | null;
  strength: number;
}

export async function fetchSignals(_topics: string[]): Promise<RawSignal[]> {
  const db = new Database(CHARLIE_DB, { readonly: true });

  try {
    // Pull recent high-strength signals from the last 14 days
    const rows = db.prepare<[], CharlieSignalRow>(`
      SELECT s.title, s.summary, s.source_url, s.source_name, s.signal_type, s.signal_date, s.strength
      FROM signals s
      WHERE s.signal_date >= date('now', '-14 days')
        AND s.strength >= 0.7
        AND s.title IS NOT NULL
        AND s.summary IS NOT NULL
      ORDER BY s.strength DESC, s.signal_date DESC
      LIMIT 20
    `).all();

    return rows.map((r) => ({
      title: r.title!,
      summary: r.summary!,
      url: r.source_url ?? undefined,
      source: r.source_name ?? undefined,
      topic: r.signal_type ?? undefined,
    }));
  } finally {
    db.close();
  }
}
