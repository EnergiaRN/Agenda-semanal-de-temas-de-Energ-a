"use client";

import { useEffect, useMemo, useState } from "react";
import type { Topic } from "./types";
import { statusClass } from "./types";

type FilterState = { week: string; area: string; status: string; origin: string; search: string };
type ComparisonPeriod = "week" | "month" | "year";
type ComparisonMeasure = "count" | "percent";

const initialFilters: FilterState = { week: "", area: "", status: "", origin: "", search: "" };
const currentYear = String(new Date().getFullYear());

function isoWeekNumber(dateString: string) {
  const date = new Date(`${dateString}T12:00:00Z`);
  const weekday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - weekday + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4, 12));
  const firstWeekday = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstWeekday + 3);
  return 1 + Math.round((date.getTime() - firstThursday.getTime()) / 604800000);
}

function periodDetails(topic: Topic, period: ComparisonPeriod) {
  const date = new Date(`${topic.scheduledDate}T12:00:00`);
  if (period === "year") return { key: topic.scheduledDate.slice(0, 4), label: topic.scheduledDate.slice(0, 4), sort: topic.scheduledDate.slice(0, 4) };
  if (period === "month") return {
    key: topic.scheduledDate.slice(0, 7),
    label: date.toLocaleDateString("es-AR", { month: "short", year: "numeric" }).replace(" de ", " "),
    sort: topic.scheduledDate.slice(0, 7),
  };
  return { key: topic.weekId, label: `S${isoWeekNumber(topic.scheduledDate)} · ${topic.weekLabel.replace("Semana del ", "").replace(" al ", "–")}`, sort: topic.weekStart };
}

export function PublicDashboard() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [filters, setFilters] = useState(initialFilters);
  const [comparisonPeriod, setComparisonPeriod] = useState<ComparisonPeriod>("week");
  const [comparisonMeasure, setComparisonMeasure] = useState<ComparisonMeasure>("count");
  const [comparisonArea, setComparisonArea] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/topics")
      .then((r) => r.json())
      .then((data) => setTopics(data.topics ?? []))
      .finally(() => setLoading(false));
  }, []);

  const weeks = useMemo(() => [...new Map(topics.map((t) => [t.weekId, { id: t.weekId, label: t.weekLabel, start: t.weekStart, number: isoWeekNumber(t.scheduledDate) }])).values()].sort((a,b) => b.start.localeCompare(a.start)), [topics]);
  const areas = useMemo(() => [...new Set(topics.map((t) => t.area))].sort(), [topics]);
  const statuses = useMemo(() => [...new Set(topics.map((t) => t.status))].sort(), [topics]);

  useEffect(() => {
    if (!filters.week && weeks.length) setFilters((f) => ({ ...f, week: weeks[0].id }));
  }, [weeks, filters.week]);

  const filtered = useMemo(() => topics.filter((t) =>
    (!filters.week || t.weekId === filters.week) &&
    (!filters.area || t.area === filters.area) &&
    (!filters.status || t.status === filters.status) &&
    (!filters.origin || t.origin === filters.origin) &&
    (!filters.search || `${t.title} ${t.area}`.toLocaleLowerCase("es").includes(filters.search.toLocaleLowerCase("es")))
  ), [topics, filters]);
  const selectedWeek = weeks.find((week) => week.id === filters.week);

  const published = filtered.filter((t) => t.status === "Publicado").length;
  const postponed = filtered.filter((t) => t.status === "Postergado").length;
  const active = filtered.filter((t) => ["Planificado", "En producción"].includes(t.status)).length;
  const unplanned = filtered.filter((t) => t.origin === "No planificado").length;
  const execution = filtered.length ? Math.round((published / filtered.length) * 100) : 0;
  const byArea = Object.entries(filtered.reduce<Record<string, number>>((acc, t) => { acc[t.area] = (acc[t.area] ?? 0) + 1; return acc; }, {})).sort((a,b) => b[1]-a[1]);
  const maxArea = Math.max(1, ...byArea.map(([,v]) => v));

  const comparisonSeries = useMemo(() => {
    const grouped = new Map<string, { key:string; label:string; sort:string; total:number; published:number; notFulfilled:number; postponed:number; open:number }>();
    topics.filter((t) =>
      (!comparisonArea || t.area === comparisonArea) &&
      (comparisonPeriod !== "month" || t.scheduledDate.startsWith(currentYear))
    ).forEach((topic) => {
      const period = periodDetails(topic, comparisonPeriod);
      const bucket = grouped.get(period.key) ?? { ...period, total:0, published:0, notFulfilled:0, postponed:0, open:0 };
      bucket.total += 1;
      if (topic.status === "Publicado") bucket.published += 1;
      else if (topic.status === "No cumplido") bucket.notFulfilled += 1;
      else if (topic.status === "Postergado") bucket.postponed += 1;
      else if (topic.status !== "Cancelado") bucket.open += 1;
      grouped.set(period.key, bucket);
    });
    const sorted = [...grouped.values()].sort((a,b) => a.sort.localeCompare(b.sort));
    return comparisonPeriod === "week" ? sorted.slice(-4) : sorted;
  }, [topics, comparisonArea, comparisonPeriod]);
  const chartValue = (value:number, total:number) => comparisonMeasure === "percent" ? Math.round((value / Math.max(1, total)) * 100) : value;
  const maxComparison = comparisonMeasure === "percent" ? 100 : Math.max(1, ...comparisonSeries.flatMap((item) => [item.published, item.notFulfilled, item.postponed, item.open]));
  const chartLabel = (value:number, total:number) => `${chartValue(value,total)}${comparisonMeasure === "percent" ? "%" : ""}`;

  const byDay = Object.entries(filtered.reduce<Record<string, Topic[]>>((acc, t) => { const key = `${t.scheduledDate}|${t.dayLabel}`; (acc[key] ??= []).push(t); return acc; }, {})).sort((a,b) => a[0].localeCompare(b[0]));
  const lastUpdated = topics.length ? new Date(Math.max(...topics.map((t) => new Date(t.updatedAt).getTime()))).toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short" }) : "sin datos";

  if (loading) return <div className="loading">Preparando el tablero…</div>;

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#inicio"><img className="brand-logo" src="/logo-secretaria-energia-ambiente.jpg" alt="Secretaría de Energía y Ambiente · Gobierno de Río Negro" /></a>
        <div className="top-actions"><a className="manage-link" href="/gestion">Ingresar a gestión</a></div>
      </header>
      <main id="inicio">
        <section className="hero">
          <div className="eyebrow">Agenda institucional</div>
          <h1>Seguimiento semanal de temas</h1>
          <p>Una vista simple y transparente de los temas planificados, los asuntos que surgen durante la semana y el avance de cada área.</p>
          <div className="updated">Última actualización: {lastUpdated}</div>
        </section>
        <div className="content">
          <section className="filter-panel" aria-label="Filtros del tablero">
            <div className="field"><label htmlFor="week">Semana</label><select id="week" value={filters.week} onChange={(e) => setFilters({...filters, week:e.target.value})}><option value="">Todas las semanas</option>{weeks.map((w) => <option key={w.id} value={w.id}>Semana {w.number} · {w.label.replace("Semana del ", "")}</option>)}</select></div>
            <div className="field"><label htmlFor="area">Área</label><select id="area" value={filters.area} onChange={(e) => setFilters({...filters, area:e.target.value})}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></div>
            <div className="field"><label htmlFor="status">Estado</label><select id="status" value={filters.status} onChange={(e) => setFilters({...filters, status:e.target.value})}><option value="">Todos</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="field"><label htmlFor="origin">Origen</label><select id="origin" value={filters.origin} onChange={(e) => setFilters({...filters, origin:e.target.value})}><option value="">Todos</option><option>Planificado</option><option>No planificado</option></select></div>
            <div className="field"><label htmlFor="search">Buscar tema</label><input id="search" value={filters.search} onChange={(e) => setFilters({...filters, search:e.target.value})} placeholder="Palabra o área" /></div>
          </section>
          {selectedWeek && <section className="week-focus" aria-live="polite"><div className="week-focus-number"><span>Semana</span>{selectedWeek.number}</div><div><strong>Semana {selectedWeek.number} del año</strong><span>{selectedWeek.label}</span></div></section>}
          <section className="metrics">
            <div className="metric" style={{"--tone":"#007BE0"} as React.CSSProperties}><div className="metric-label">Temas en agenda</div><div className="metric-value">{filtered.length}</div><div className="metric-note">Para los filtros seleccionados</div></div>
            <div className="metric" style={{"--tone":"#6AC64F"} as React.CSSProperties}><div className="metric-label">Publicados</div><div className="metric-value">{published}</div><div className="metric-note">{execution}% de ejecución</div></div>
            <div className="metric" style={{"--tone":"#E8A333"} as React.CSSProperties}><div className="metric-label">Postergados</div><div className="metric-value">{postponed}</div><div className="metric-note">Reprogramados para seguimiento</div></div>
            <div className="metric"><div className="metric-label">En curso</div><div className="metric-value">{active}</div><div className="metric-note">Planificados o en producción</div></div>
            <div className="metric" style={{"--tone":"#007BE0"} as React.CSSProperties}><div className="metric-label">No planificados</div><div className="metric-value">{unplanned}</div><div className="metric-note">Incorporados durante la semana</div></div>
          </section>
          <section className="dashboard-grid">
            <article className="panel"><div className="panel-head"><div><h2>Distribución por área</h2><div className="panel-sub">Cantidad de temas en la selección</div></div></div>{byArea.length ? <div className="bar-list">{byArea.map(([area, value]) => <div className="bar-row" key={area}><div className="bar-label" title={area}>{area}</div><div className="bar-track"><div className="bar-fill" style={{width:`${(value/maxArea)*100}%`}} /></div><div className="bar-number">{value}</div></div>)}</div> : <div className="empty">No hay temas para estos filtros.</div>}</article>
            <article className="panel comparison-panel">
              <div className="panel-head chart-head"><div><h2>Evolución de la agenda</h2><div className="panel-sub">{comparisonPeriod === "week" ? "Últimas cuatro semanas" : comparisonPeriod === "month" ? `Meses del año en curso (${currentYear})` : "Histórico completo por año"}</div></div></div>
              <div className="chart-filters" aria-label="Filtros del gráfico de evolución">
                <div className="period-switch" role="group" aria-label="Período de comparación">{(["week","month","year"] as ComparisonPeriod[]).map((period) => <button key={period} className={comparisonPeriod===period?"active":""} onClick={()=>setComparisonPeriod(period)}>{period === "week" ? "Semanal" : period === "month" ? "Mensual" : "Anual"}</button>)}</div>
                <div className="period-switch measure-switch" role="group" aria-label="Unidad del gráfico"><button className={comparisonMeasure==="count"?"active":""} onClick={()=>setComparisonMeasure("count")}>Cantidad</button><button className={comparisonMeasure==="percent"?"active":""} onClick={()=>setComparisonMeasure("percent")}>Porcentaje</button></div>
                <div className="field compact"><label htmlFor="comparisonArea">Área del gráfico</label><select id="comparisonArea" value={comparisonArea} onChange={(e)=>setComparisonArea(e.target.value)}><option value="">Todas las áreas</option>{areas.map((area)=><option key={area}>{area}</option>)}</select></div>
              </div>
              {comparisonSeries.length ? <div className="column-chart">{comparisonSeries.map((item) => <div className="column-group" key={item.key} title={`${item.label}: ${item.total} temas`}><div className="columns"><div className="chart-column published" style={{height:`${(chartValue(item.published,item.total)/maxComparison)*100}%`}}><span>{chartLabel(item.published,item.total)}</span></div><div className="chart-column not-fulfilled" style={{height:`${(chartValue(item.notFulfilled,item.total)/maxComparison)*100}%`}}><span>{chartLabel(item.notFulfilled,item.total)}</span></div><div className="chart-column postponed" style={{height:`${(chartValue(item.postponed,item.total)/maxComparison)*100}%`}}><span>{chartLabel(item.postponed,item.total)}</span></div><div className="chart-column open" style={{height:`${(chartValue(item.open,item.total)/maxComparison)*100}%`}}><span>{chartLabel(item.open,item.total)}</span></div></div><div className="period-caption">{item.label}<strong>{item.total} temas</strong></div></div>)}</div> : <div className="empty">No hay datos para esta comparación.</div>}
              <div className="legend"><span><i style={{background:"#6AC64F"}}/>Publicado</span><span><i style={{background:"#B8443D"}}/>No cumplido</span><span><i style={{background:"#F0AD3D"}}/>Postergado</span><span><i style={{background:"#007BE0"}}/>En curso</span></div>
            </article>
            <article className="panel full"><div className="panel-head"><div><h2>Agenda detallada</h2><div className="panel-sub">Temas agrupados por día</div></div></div>{byDay.length ? <div className="agenda">{byDay.map(([key, list]) => <div className="day-group" key={key}><div className="day-label">{list[0].dayLabel}<br/><span style={{fontWeight:500,color:"#5e6864"}}>{new Date(`${list[0].scheduledDate}T12:00:00`).toLocaleDateString("es-AR", {day:"numeric",month:"short"})}</span></div><div className="topic-list">{list.map((t) => <div className="topic-card" key={t.id}><div><div className="topic-area">{t.area}</div>{t.origin === "No planificado" && <div className="origin-tag">No planificado</div>}</div><div className="topic-title">{t.title}</div><div className={statusClass(t.status)}>{t.status}</div></div>)}</div></div>)}</div> : <div className="empty">No hay temas para mostrar.</div>}</article>
          </section>
        </div>
      </main>
      <footer className="footer"><strong>Secretaría de Energía y Ambiente · Río Negro</strong><span>Información de seguimiento interno compartida en modo público de solo lectura.</span></footer>
    </div>
  );
}
