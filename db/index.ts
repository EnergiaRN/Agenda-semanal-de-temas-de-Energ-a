import { env } from "cloudflare:workers";
import { seedTopics, seedWeeks } from "./seed";

export function getD1() {
  if (!env.DB) throw new Error("La base de datos del sitio no está disponible.");
  return env.DB;
}

export async function ensureDatabase() {
  const db = getD1();
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS weeks (id TEXT PRIMARY KEY NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, label TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS weeks_start_date_idx ON weeks (start_date)"),
    db.prepare("CREATE TABLE IF NOT EXISTS topics (id TEXT PRIMARY KEY NOT NULL, week_id TEXT NOT NULL REFERENCES weeks(id) ON DELETE CASCADE, scheduled_date TEXT NOT NULL, day_label TEXT NOT NULL, area TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Planificado', origin TEXT NOT NULL DEFAULT 'Planificado', source TEXT, notes TEXT, published_url TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE INDEX IF NOT EXISTS topics_week_idx ON topics (week_id)"),
    db.prepare("CREATE INDEX IF NOT EXISTS topics_area_idx ON topics (area)"),
    db.prepare("DROP INDEX IF EXISTS topics_week_title_idx"),
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS topics_week_date_title_idx ON topics (week_id, scheduled_date, title)"),
    db.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)"),
  ]);

  const seeded = await db.prepare("SELECT value FROM settings WHERE key = ?").bind("july_seed_v2").first();
  if (!seeded) {
    const weekStatements = seedWeeks.map((w) => db.prepare("INSERT OR IGNORE INTO weeks (id,start_date,end_date,label) VALUES (?,?,?,?)").bind(w.id,w.startDate,w.endDate,w.label));
    const topicStatements = seedTopics.map((x) => db.prepare("INSERT OR IGNORE INTO topics (id,week_id,scheduled_date,day_label,area,title,status,origin) VALUES (?,?,?,?,?,?,?,'Planificado')").bind(x.id,x.weekId,x.scheduledDate,x.dayLabel,x.area,x.title,x.status));
    await db.batch([...weekStatements, ...topicStatements, db.prepare("INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)").bind("july_seed_v2","done")]);
  }
  return db;
}
