"use client";

import { useEffect, useMemo, useState } from "react";
import type { Topic } from "./types";
import { statusClass } from "./types";

type FilterState = { week: string; area: string; status: string; search: string };
const initialFilters: FilterState = { week: "", area: "", status: "", search: "" };

function shortWeek(label: string) {
  return label.replace("Semana del ", "").replace(" al ", "–");
}

export function PublicDashboard() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/topics")
      .then((r) => r.json())
      .then((data) => setTopics(data.topics ?? []))
      .finally(() => setLoading(false));
  }, []);

  const weeks = useMemo(() => [...new Map(topics.map((t) => [t.weekId, { id: t.weekId, label: t.weekLabel, start: t.weekStart }])).values()].sort((a,b) => b.start.localeCompare(a.start)), [topics]);
  const areas = useMemo(() => [...new Set(topics.map((t) => t.area))].sort(), [topics]);
  const statuses = useMemo(() => [...new Set(topics.map((t) => t.status))].sort(), [topics]);

  useEffect(() => {
    if (!filters.week && weeks.length) setFilters((f) => ({ ...f, week: weeks[0].id }));
  }, [weeks, filters.week]);

  const filtered = useMemo(() => topics.filter((t) =>
    (!filters.week || t.weekId === filters.week) &&
    (!filters.area || t.area === filters.area) &&
    (!filters.status || t.status === filters.status) &&
    (!filters.search || `${t.title} ${t.area}`.toLocaleLowerCase("es").includes(filters.search.toLocaleLowerCase("es")))
  ), [topics, filters]);

  const published = filtered.filter((t) => t.status === "Publicado").length;
  const postponed = filtered.filter((t) => t.status === "Postergado").length;
  const active = filtered.filter((t) => ["Planificado", "En producción"].includes(t.status)).length;
  const execution = filtered.length ? Math.round((published / filtered.length) * 100) : 0;
  const byArea = Object.entries(filtered.reduce<Record<string, number>>((acc, t) => { acc[t.area] = (acc[t.area] ?? 0) + 1; return acc; }, {})).sort((a,b) => b[1]-a[1]);
  const maxArea = Math.max(1, ...byArea.map(([,v]) => v));
  const weekSeries = weeks.slice().reverse().map((w) => {
    const list = topics.filter((t) => t.weekId === w.id);
    return { ...w, total: list.length, published: list.filter((t) => t.status === "Publicado").length, postponed: list.filter((t) => t.status === "Postergado").length, open: list.filter((t) => !["Publicado", "Postergado", "Cancelado"].includes(t.status)).length };
  });
  const maxWeek = Math.max(1, ...weekSeries.map((w) => w.total));
  const byDay = Object.entries(filtered.reduce<Record<string, Topic[]>>((acc, t) => { const key = `${t.scheduledDate}|${t.dayLabel}`; (acc[key] ??= []).push(t); return acc; }, {})).sort((a,b) => a[0].localeCompare(b[0]));
  const lastUpdated = topics.length ? new Date(Math.max(...topics.map((t) => new Date(t.updatedAt).getTime()))).toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short" }) : "sin datos";

  if (loading) return <div className="loading">Preparando el tablero…</div>;

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#inicio"><i className="brand-mark" /><span><strong>Secretaría de Energía y Ambiente</strong><span>Gobierno de Río Negro</span></span></a>
        <div className="top-actions"><a className="manage-link" href="/gestion">Ingresar a gestión</a></div>
      </header>
      <main id="inicio">
        <section className="hero">
          <div className="eyebrow">Agenda institucional</div>
          <h1>Seguimiento semanal de temas</h1>
          <p>Una vista simple y transparente de los temas planificados, su avance y la participación de cada área.</p>
          <div className="updated">Última actualización: {lastUpdated}</div>
        </section>
        <div className="content">
          <section className="filter-panel" aria-label="Filtros del tablero">
            <div className="field"><label htmlFor="week">Semana</label><select id="week" value={filters.week} onChange={(e) => setFilters({...filters, week:e.target.value})}><option value="">Todas</option>{weeks.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}</select></div>
            <div className="field"><label htmlFor="area">Área</label><select id="area" value={filters.area} onChange={(e) => setFilters({...filters, area:e.target.value})}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></div>
            <div className="field"><label htmlFor="status">Estado</label><select id="status" value={filters.status} onChange={(e) => setFilters({...filters, status:e.target.value})}><option value="">Todos</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="field"><label htmlFor="search">Buscar tema</label><input id="search" value={filters.search} onChange={(e) => setFilters({...filters, search:e.target.value})} placeholder="Palabra o área" /></div>
          </section>
          <section className="metrics">
            <div className="metric" style={{"--tone":"#007BE0"} as React.CSSProperties}><div className="metric-label">Temas en agenda</div><div className="metric-value">{filtered.length}</div><div className="metric-note">Para los filtros seleccionados</div></div>
            <div className="metric" style={{"--tone":"#6AC64F"} as React.CSSProperties}><div className="metric-label">Publicados</div><div className="metric-value">{published}</div><div className="metric-note">{execution}% de ejecución</div></div>
            <div className="metric" style={{"--tone":"#E8A333"} as React.CSSProperties}><div className="metric-label">Postergados</div><div className="metric-value">{postponed}</div><div className="metric-note">Reprogramados para seguimiento</div></div>
            <div className="metric"><div className="metric-label">En curso</div><div className="metric-value">{active}</div><div className="metric-note">Planificados o en producción</div></div>
          </section>
          <section className="dashboard-grid">
            <article className="panel"><div className="panel-head"><div><h2>Distribución por área</h2><div className="panel-sub">Cantidad de temas en la selección</div></div></div>{byArea.length ? <div className="bar-list">{byArea.map(([area, value]) => <div className="bar-row" key={area}><div className="bar-label" title={area}>{area}</div><div className="bar-track"><div className="bar-fill" style={{width:`${(value/maxArea)*100}%`}} /></div><div className="bar-number">{value}</div></div>)}</div> : <div className="empty">No hay temas para estos filtros.</div>}</article>
            <article className="panel"><div className="panel-head"><div><h2>Evolución semanal</h2><div className="panel-sub">Volumen y estado de la agenda</div></div></div><div className="week-chart">{weekSeries.map((w) => <div className="week-column" key={w.id}><div className="stack" title={`${w.label}: ${w.total} temas`}><div className="stack-segment published" style={{height:`${(w.published/maxWeek)*100}%`}}/><div className="stack-segment postponed" style={{height:`${(w.postponed/maxWeek)*100}%`}}/><div className="stack-segment open" style={{height:`${(w.open/maxWeek)*100}%`}}/></div><div className="week-caption">{shortWeek(w.label)}<br/><strong>{w.total}</strong></div></div>)}</div><div className="legend"><span><i style={{background:"#6AC64F"}}/>Publicado</span><span><i style={{background:"#F0AD3D"}}/>Postergado</span><span><i style={{background:"#007BE0"}}/>En curso</span></div></article>
            <article className="panel full"><div className="panel-head"><div><h2>Agenda detallada</h2><div className="panel-sub">Temas agrupados por día</div></div></div>{byDay.length ? <div className="agenda">{byDay.map(([key, list]) => <div className="day-group" key={key}><div className="day-label">{list[0].dayLabel}<br/><span style={{fontWeight:500,color:"#5e6864"}}>{new Date(`${list[0].scheduledDate}T12:00:00`).toLocaleDateString("es-AR", {day:"numeric",month:"short"})}</span></div><div className="topic-list">{list.map((t) => <div className="topic-card" key={t.id}><div className="topic-area">{t.area}</div><div className="topic-title">{t.title}</div><div className={statusClass(t.status)}>{t.status}</div></div>)}</div></div>)}</div> : <div className="empty">No hay temas para mostrar.</div>}</article>
          </section>
        </div>
      </main>
      <footer className="footer"><strong>Secretaría de Energía y Ambiente · Río Negro</strong><span>Información de seguimiento interno compartida en modo público de solo lectura.</span></footer>
    </div>
  );
}
