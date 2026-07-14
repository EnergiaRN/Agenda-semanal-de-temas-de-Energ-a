"use client";

import { useEffect, useMemo, useState } from "react";
import { AREAS, STATUSES, type Topic, statusClass } from "../types";

type DraftTopic = { id:string; scheduledDate:string; dayLabel:string; area:string; title:string; origin:string; source:null };

const dayOffsets: Record<string, number> = { LUNES:0, MARTES:1, "MIÉRCOLES":2, MIERCOLES:2, JUEVES:3, VIERNES:4, "SÁBADO":5, SABADO:5, DOMINGO:6 };
const areaAliases: Record<string, string> = {
  AMBIENTE:"AMBIENTE", DPA:"DPA", GENERAL:"GENERAL", MINERIA:"MINERÍA", "MINERÍA":"MINERÍA",
  HIDROCARBUROS:"HIDROCARBUROS", PUERTOS:"PARQUES Y PUERTOS", PARQUES:"PARQUES Y PUERTOS",
  "PARQUES Y PUERTOS":"PARQUES Y PUERTOS", "AREAS INDUSTRIALES":"ÁREAS INDUSTRIALES", "ÁREAS INDUSTRIALES":"ÁREAS INDUSTRIALES",
  "ENERGIA ELECTRICA":"ENERGÍA ELÉCTRICA", "ENERGÍA ELÉCTRICA":"ENERGÍA ELÉCTRICA",
  "ENERGIA EN TU HOGAR":"ENERGÍA EN TU HOGAR", "ENERGÍA EN TU HOGAR":"ENERGÍA EN TU HOGAR",
  "ENERGIA PARA TU HOGAR":"ENERGÍA EN TU HOGAR", "ENERGÍA PARA TU HOGAR":"ENERGÍA EN TU HOGAR",
};

function normalizeKey(value:string) { return value.replace(/[*_]/g,"").replace(/\s+/g," ").trim().toLocaleUpperCase("es"); }
function stripBullet(value:string) { return value.replace(/^[\s\-–—•▪▫◾◽🔹🔸✅☑️📌👉➡️🟢🔵⚡💧⛏️🌱🏭🛢️]+/u,"").trim(); }
function addDays(date:string, offset:number) { const d=new Date(`${date}T12:00:00`); d.setDate(d.getDate()+offset); return d.toISOString().slice(0,10); }
function prettyDate(date:string) { return new Date(`${date}T12:00:00`).toLocaleDateString("es-AR",{day:"numeric",month:"long"}); }
function mondayOfCurrentWeek() { const d=new Date(); const day=(d.getDay()+6)%7; d.setHours(12,0,0,0); d.setDate(d.getDate()-day); return d.toISOString().slice(0,10); }

function canonicalArea(value:string) {
  const key=normalizeKey(value).replace(/[.:]+$/g,"");
  return areaAliases[key] ?? null;
}

function parseMessage(text:string, weekStart:string):DraftTopic[] {
  const lines=text.split(/\r?\n/).map((x)=>x.trim()).filter(Boolean);
  const result:DraftTopic[]=[];
  let day="Lunes", offset=0, area:string|null=null;
  for (const raw of lines) {
    const cleaned=stripBullet(raw.replace(/[*_]/g,""));
    const dayMatch=normalizeKey(cleaned).match(/^(LUNES|MARTES|MI[EÉ]RCOLES|JUEVES|VIERNES|S[AÁ]BADO|DOMINGO)(?:\s+\d{1,2})?\s*:?️?$/u);
    if (dayMatch) { const key=dayMatch[1]; offset=dayOffsets[key] ?? 0; day=key.charAt(0)+key.slice(1).toLocaleLowerCase("es"); area=null; continue; }
    const colon=cleaned.match(/^([^:]{2,45}):\s*(.+)$/);
    if (colon) {
      const detected=canonicalArea(colon[1]);
      if (detected) { area=detected; result.push({id:crypto.randomUUID(),scheduledDate:addDays(weekStart,offset),dayLabel:day,area,title:colon[2].trim(),origin:"Planificado",source:null}); continue; }
    }
    const heading=canonicalArea(cleaned);
    if (heading) { area=heading; continue; }
    const looksLikeIntro=/^(AGENDA|TEMAS|SEMANA|BUEN|HOLA|COMPARTIMOS|ESTA SEMANA|PARA ESTA SEMANA|EQUIPO|📅)/i.test(cleaned);
    if (area && !looksLikeIntro && cleaned.length>8) result.push({id:crypto.randomUUID(),scheduledDate:addDays(weekStart,offset),dayLabel:day,area,title:cleaned,origin:"Planificado",source:null});
  }
  return result;
}

export function ManagementClient({userEmail,signOutPath}:{userEmail:string;signOutPath:string}) {
  const [weekStart,setWeekStart]=useState(mondayOfCurrentWeek());
  const [message,setMessage]=useState("");
  const [drafts,setDrafts]=useState<DraftTopic[]>([]);
  const [topics,setTopics]=useState<Topic[]>([]);
  const [notice,setNotice]=useState<{type:"success"|"error";text:string}|null>(null);
  const [saving,setSaving]=useState(false);

  const load=()=>fetch("/api/topics").then(r=>r.json()).then(d=>setTopics(d.topics??[]));
  useEffect(()=>{load();},[]);
  const currentTopics=useMemo(()=>topics.filter(t=>t.weekId===weekStart),[topics,weekStart]);

  function detect() {
    const parsed=parseMessage(message,weekStart);
    setDrafts(parsed); setNotice(parsed.length?null:{type:"error",text:"No pude detectar temas. Verificá que cada tema tenga un área seguida de dos puntos, por ejemplo: AMBIENTE: Inspección…"});
  }
  function updateDraft(id:string,key:keyof DraftTopic,value:string) { setDrafts(ds=>ds.map(d=>d.id===id?{...d,[key]:value}:d)); }
  function removeDraft(id:string) { setDrafts(ds=>ds.filter(d=>d.id!==id)); }
  async function save() {
    setSaving(true); setNotice(null);
    const end=addDays(weekStart,6);
    const response=await fetch("/api/topics",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({week:{id:weekStart,startDate:weekStart,endDate:end,label:`Semana del ${prettyDate(weekStart)} al ${prettyDate(end)}`},topics:drafts})});
    const data=await response.json(); setSaving(false);
    if(!response.ok){setNotice({type:"error",text:data.error??"No fue posible guardar."});return;}
    setNotice({type:"success",text:`Listo: se guardaron ${data.saved} temas nuevos. Los repetidos se omitieron automáticamente.`}); setDrafts([]); setMessage(""); await load();
  }
  async function setStatus(id:string,status:string) {
    setTopics(ts=>ts.map(t=>t.id===id?{...t,status}:t));
    const response=await fetch("/api/topics",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({id,status})});
    if(!response.ok){setNotice({type:"error",text:"No se pudo actualizar el estado."});await load();}
  }

  return <div className="manage-shell">
    <header className="topbar"><a className="brand" href="/"><i className="brand-mark"/><span><strong>Gestión de agenda</strong><span>Secretaría de Energía y Ambiente</span></span></a><div className="top-actions"><a className="manage-link" href="/">Ver tablero público</a><a className="manage-link" href={signOutPath}>Salir</a></div></header>
    <main className="manage-main">
      <div className="manage-intro"><div><div className="eyebrow">Carga privada</div><h1>Pegá el mensaje. Nada más.</h1><p>El sistema separa días, áreas y temas. Revisás el resultado y confirmás una sola vez. Después actualizás cada tema con botones rápidos.</p></div><div className="helper">Sesión: {userEmail}</div></div>
      <div className="steps"><span className={`step ${!drafts.length?"active":""}`}>1 · Pegar mensaje</span><span className={`step ${drafts.length?"active":""}`}>2 · Revisar</span><span className="step">3 · Confirmar</span></div>
      <section className="panel">
        <div className="composer">
          <div><div className="field"><label htmlFor="weekStart">Lunes de la semana</label><input id="weekStart" type="date" value={weekStart} onChange={e=>setWeekStart(e.target.value)}/></div><p className="helper">No hace falta modificar nada más. El día de cada tema se calcula desde este lunes.</p><button className="button primary" onClick={detect} disabled={!message.trim()}>Detectar temas</button></div>
          <div className="field"><label htmlFor="message">Mensaje general de WhatsApp</label><textarea id="message" className="paste-box" value={message} onChange={e=>setMessage(e.target.value)} placeholder={'Pegá aquí el mensaje completo.\n\nEjemplo:\nLUNES 20\nAMBIENTE: Inspección en…\nDPA: Inicio de obra…\n\nMARTES 21\nENERGÍA ELÉCTRICA: Avance de…'}/></div>
        </div>
        {notice&&<div className={`notice ${notice.type}`}>{notice.text}</div>}
        {!!drafts.length&&<div className="review"><div className="panel-head"><div><h2>Revisión rápida</h2><div className="panel-sub">{drafts.length} temas detectados. Podés corregir cualquier campo antes de guardar.</div></div></div>{drafts.map(d=><div className="review-row" key={d.id}><input type="date" value={d.scheduledDate} onChange={e=>updateDraft(d.id,"scheduledDate",e.target.value)}/><select value={d.area} onChange={e=>updateDraft(d.id,"area",e.target.value)}>{AREAS.map(a=><option key={a}>{a}</option>)}</select><input value={d.title} onChange={e=>updateDraft(d.id,"title",e.target.value)}/><button className="small-icon" aria-label="Quitar tema" onClick={()=>removeDraft(d.id)}>×</button></div>)}<div className="button-row"><button className="button green" onClick={save} disabled={saving}>{saving?"Guardando…":`Confirmar ${drafts.length} temas`}</button><button className="button secondary" onClick={()=>setDrafts([])}>Volver al mensaje</button></div></div>}
      </section>

      <section className="panel manage-list"><div className="panel-head"><div><h2>Estado de la semana</h2><div className="panel-sub">Un toque alcanza para actualizar cada tema.</div></div><div className="field"><label htmlFor="manageWeek">Semana</label><input id="manageWeek" type="date" value={weekStart} onChange={e=>setWeekStart(e.target.value)}/></div></div>{currentTopics.length?currentTopics.map(t=><div className="manage-topic" key={t.id}><div><div className="topic-area">{t.area}</div><div className={statusClass(t.status)} style={{marginTop:6}}>{t.status}</div></div><div className="topic-title">{t.title}</div><div className="quick-status">{STATUSES.map(s=><button key={s} className={t.status===s?"selected":""} onClick={()=>setStatus(t.id,s)}>{s}</button>)}</div></div>):<div className="empty">Todavía no hay temas para esta semana.</div>}</section>
    </main>
  </div>;
}
