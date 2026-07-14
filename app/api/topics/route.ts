import { getChatGPTUser } from "../../chatgpt-auth";
import { ensureDatabase } from "../../../db";
import { AREAS, STATUSES } from "../../types";

const ADMIN_EMAIL = "energia.rionegro@gmail.com";

function isAdmin(email?: string | null) {
  return process.env.NODE_ENV !== "production" || email?.toLocaleLowerCase() === ADMIN_EMAIL;
}

export async function GET() {
  try {
    const db = await ensureDatabase();
    const result = await db.prepare(`SELECT t.id, t.week_id AS weekId, w.label AS weekLabel, w.start_date AS weekStart,
      t.scheduled_date AS scheduledDate, t.day_label AS dayLabel, t.area, t.title, t.status, t.origin, t.source,
      t.updated_at AS updatedAt FROM topics t JOIN weeks w ON w.id=t.week_id
      ORDER BY w.start_date DESC, t.scheduled_date ASC, t.created_at ASC`).all();
    return Response.json({ topics: result.results });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No fue posible leer los temas." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!isAdmin(user?.email)) return Response.json({ error: "Acceso no autorizado." }, { status: 403 });
  try {
    const body = await request.json() as { week?: { id:string; startDate:string; endDate:string; label:string }; topics?: Array<{ id?:string; scheduledDate:string; dayLabel:string; area:string; title:string; origin?:string; source?:string|null }> };
    if (!body.week || !body.topics?.length) return Response.json({ error: "No se detectaron temas para guardar." }, { status: 400 });
    const db = await ensureDatabase();
    const week = body.week;
    await db.prepare("INSERT INTO weeks (id,start_date,end_date,label) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET end_date=excluded.end_date,label=excluded.label").bind(week.id,week.startDate,week.endDate,week.label).run();
    const validAreas = new Set<string>(AREAS);
    const inserts = body.topics.filter((x) => x.title?.trim() && validAreas.has(x.area)).map((x) => db.prepare("INSERT OR IGNORE INTO topics (id,week_id,scheduled_date,day_label,area,title,status,origin,source) VALUES (?,?,?,?,?,?,'Planificado',?,?)").bind(x.id ?? crypto.randomUUID(),week.id,x.scheduledDate,x.dayLabel,x.area,x.title.trim(),x.origin ?? "Planificado",x.source ?? null));
    if (!inserts.length) return Response.json({ error: "Revisá las áreas y los títulos detectados." }, { status: 400 });
    const results = await db.batch(inserts);
    return Response.json({ saved: results.reduce((n, r) => n + Number(r.meta?.changes ?? 0), 0) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No fue posible guardar la agenda." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getChatGPTUser();
  if (!isAdmin(user?.email)) return Response.json({ error: "Acceso no autorizado." }, { status: 403 });
  const body = await request.json() as { id?:string; status?:string };
  if (!body.id || !body.status || !STATUSES.includes(body.status as (typeof STATUSES)[number])) return Response.json({ error: "Estado inválido." }, { status: 400 });
  const db = await ensureDatabase();
  await db.prepare("UPDATE topics SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(body.status,body.id).run();
  return Response.json({ ok: true });
}
