"use client";

import { useEffect, useMemo, useState } from "react";
import { AREAS, STATUSES, type Topic, statusClass } from "../types";

type DraftTopic = { id:string; scheduledDate:string; dayLabel:string; area:string; title:string; origin:string; source:string|null };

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
function today() { const d=new Date(); d.setHours(12,0,0,0); return d.toISOString().slice(0,10); }
function mondayFor(date:string) { const d=new Date(`${date}T12:00:00`); const offset=(d.getDay()+6)%7; d.setDate(d.getDate()-offset); return d.toISOString().slice(0,10); }
function mondayOfCurrentWeek() { return mondayFor(today()); }
function dayLabel(date:string) { const value=new Date(`${date}T12:00:00`).toLocaleDateString("es-AR",{weekday:"long"}); return value.charAt(0).toLocaleUpperCase("es")+value.slice(1); }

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
  const [extraSaving,setExtraSaving]=useState(false);
  const [extraDate,setExtraDate]=useState(today());
  const [extraArea,setExtraArea]=useState<string>(AREAS[0]);
  const [extraTitle,setExtraTitle]=useState("");
  const [extraSource,setExtraSource]=useState("Interno");
  const [editingId,setEditingId]=useState<string|null>(null);
  const [editTitle,setEditTitle]=useState("");
  const [actionId,setActionId]=useState<string|null>(null);
  const [listNotice,setListNotice]=useState<{type:"success"|"error";text:string}|null>(null);

  const load=()=>fetch("/api/topics").then(r=>r.json()).then(d=>setTopics(d.topics??[]));
  useEffect(()=>{load();},[]);
  const currentTopics=useMemo(()=>topics.filter(t=>t.weekId===weekStart),[topics,weekStart]);
  const currentByDay=useMemo(()=>Object.entries(currentTopics.reduce<Record<string,Topic[]>>((acc,t)=>{const key=`${t.scheduledDate}|${t.dayLabel}`;(acc[key]??=[]).push(t);return acc;},{})).sort((a,b)=>a[0].localeCompare(b[0])),[currentTopics]);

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
  async function addUnplanned() {
    if (!extraTitle.trim()) return;
    setExtraSaving(true); setNotice(null);
    const start=mondayFor(extraDate); const end=addDays(start,6);
    const topic:DraftTopic={id:crypto.randomUUID(),scheduledDate:extraDate,dayLabel:dayLabel(extraDate),area:extraArea,title:extraTitle.trim(),origin:"No planificado",source:extraSource};
    const response=await fetch("/api/topics",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({week:{id:start,startDate:start,endDate:end,label:`Semana del ${prettyDate(start)} al ${prettyDate(end)}`},topics:[topic]})});
    const data=await response.json(); setExtraSaving(false);
    if(!response.ok){setNotice({type:"error",text:data.error??"No fue posible sumar el tema."});return;}
    setExtraTitle(""); setWeekStart(start); setNotice({type:"success",text:"Tema no planificado incorporado a la agenda."}); await load();
  }
  async function setStatus(id:string,status:string) {
    setTopics(ts=>ts.map(t=>t.id===id?{...t,status}:t));
    const response=await fetch("/api/topics",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({id,status})});
    if(!response.ok){setListNotice({type:"error",text:"No se pudo actualizar el estado."});await load();}
  }
  function beginEdit(topic:Topic) {
    setEditingId(topic.id); setEditTitle(topic.title); setListNotice(null);
  }
  async function saveTitle(id:string) {
    const title=editTitle.trim();
    if(!title)return;
    setActionId(id); setListNotice(null);
    const response=await fetch("/api/topics",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({id,title})});
    const data=await response.json(); setActionId(null);
    if(!response.ok){setListNotice({type:"error",text:data.error??"No se pudo editar el tema."});return;}
    setTopics(ts=>ts.map(t=>t.id===id?{...t,title}:t)); setEditingId(null); setEditTitle("");
    setListNotice({type:"success",text:"Texto del tema actualizado."});
  }
  async function deleteTopic(topic:Topic) {
    if(!window.confirm(`¿Eliminar este tema de la agenda?\n\n${topic.title}`))return;
    setActionId(topic.id); setListNotice(null);
    const response=await fetch("/api/topics",{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({id:topic.id})});
    const data=await response.json(); setActionId(null);
    if(!response.ok){setListNotice({type:"error",text:data.error??"No se pudo eliminar el tema."});return;}
    setTopics(ts=>ts.filter(t=>t.id!==topic.id)); if(editingId===topic.id){setEditingId(null);setEditTitle("");}
    setListNotice({type:"success",text:"Tema eliminado de la agenda."});
  }

  return <div className="manage-shell">
    <header className="topbar"><a className="brand" href="/"><img className="brand-logo" src="/logo-secretaria-energia-ambiente.jpg" alt="Secretaría de Energía y Ambiente · Gobierno de Río Negro"/></a><div className="top-actions"><a className="manage-link" href="/">Ver tablero público</a><a className="manage-link" href={signOutPath}>Salir</a></div></header>
    <main className="manage-main">
      <div className="manage-intro"><div><div className="eyebrow">Carga privada</div><h1>Pegá el mensaje. Nada más.</h1><p>El sistema separa días, áreas y temas. Revisás el resultado y confirmás una sola vez. Si aparece algo nuevo durante la semana, lo sumás abajo en pocos segundos.</p></div><div className="helper">Sesión: {userEmail}</div></div>
      <div className="steps"><span className={`step ${!drafts.length?"active":""}`}>1 · Pegar mensaje</span><span className={`step ${drafts.length?"active":""}`}>2 · Revisar</span><span className="step">3 · Confirmar</span></div>
      <section className="panel">
        <div className="composer">
          <div><div className="field"><label htmlFor="weekStart">Lunes de la semana</label><input id="weekStart" type="date" value={weekStart} onChange={e=>setWeekStart(e.target.value)}/></div><p className="helper">No hace falta modificar nada más. El día de cada tema se calcula desde este lunes.</p><button className="button primary" onClick={detect} disabled={!message.trim()}>Detectar temas</button></div>
          <div className="field"><label htmlFor="message">Mensaje general de WhatsApp</label><textarea id="message" className="paste-box" value={message} onChange={e=>setMessage(e.target.value)} placeholder={'Pegá aquí el mensaje completo.\n\nEjemplo:\nLUNES 20\nAMBIENTE: Inspección en…\nDPA: Inicio de obra…\n\nMARTES 21\nENERGÍA ELÉCTRICA: Avance de…'}/></div>
        </div>
        {notice&&<div className={`notice ${notice.type}`}>{notice.text}</div>}
        {!!drafts.length&&<div className="review"><div className="panel-head"><div><h2>Revisión rápida</h2><div className="panel-sub">{drafts.length} temas detectados. Podés corregir cualquier campo antes de guardar.</div></div></div>{drafts.map(d=><div className="review-row" key={d.id}><input type="date" value={d.scheduledDate} onChange={e=>updateDraft(d.id,"scheduledDate",e.target.value)}/><select value={d.area} onChange={e=>updateDraft(d.id,"area",e.target.value)}>{AREAS.map(a=><option key={a}>{a}</option>)}</select><input value={d.title} onChange={e=>updateDraft(d.id,"title",e.target.value)}/><button className="small-icon" aria-label="Quitar tema" onClick={()=>removeDraft(d.id)}>×</button></div>)}<div className="button-row"><button className="button green" onClick={save} disabled={saving}>{saving?"Guardando…":`Confirmar ${drafts.length} temas`}</button><button className="button secondary" onClick={()=>setDrafts([])}>Volver al mensaje</button></div></div>}
      </section>

      <section className="panel unplanned-panel">
        <div className="panel-head"><div><h2>Sumar un tema no planificado</h2><div className="panel-sub">Para incorporar rápidamente un asunto que surgió después de cerrar la agenda.</div></div><span className="origin-tag">No planificado</span></div>
        <div className="unplanned-form">
          <div className="field"><label htmlFor="extraDate">Fecha</label><input id="extraDate" type="date" value={extraDate} onChange={e=>setExtraDate(e.target.value)}/></div>
          <div className="field"><label htmlFor="extraArea">Área</label><select id="extraArea" value={extraArea} onChange={e=>setExtraArea(e.target.value)}>{AREAS.map(area=><option key={area}>{area}</option>)}</select></div>
          <div className="field extra-title"><label htmlFor="extraTitle">Tema</label><input id="extraTitle" value={extraTitle} onChange={e=>setExtraTitle(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") addUnplanned();}} placeholder="Descripción breve del tema"/></div>
          <div className="field"><label htmlFor="extraSource">Origen</label><select id="extraSource" value={extraSource} onChange={e=>setExtraSource(e.target.value)}><option>Interno</option><option>Externo</option></select></div>
          <button className="button primary add-extra" onClick={addUnplanned} disabled={!extraTitle.trim()||extraSaving}>{extraSaving?"Agregando…":"Agregar a la agenda"}</button>
        </div>
      </section>

      <section className="panel manage-list">
        <div className="panel-head"><div><h2>Estado de la semana</h2><div className="panel-sub">Actualizá el estado, corregí el texto o eliminá un tema.</div></div><div className="field"><label htmlFor="manageWeek">Semana</label><input id="manageWeek" type="date" value={weekStart} onChange={e=>setWeekStart(e.target.value)}/></div></div>
        {listNotice&&<div className={`notice ${listNotice.type}`}>{listNotice.text}</div>}
        {currentByDay.length?currentByDay.map(([key,list])=><div className="manage-day-block" key={key}>
          <div className="manage-day-divider"><div><strong>{list[0].dayLabel}</strong><span>{new Date(`${list[0].scheduledDate}T12:00:00`).toLocaleDateString("es-AR",{day:"numeric",month:"long"})}</span></div><i/></div>
          {list.map(t=><div className="manage-topic" key={t.id}>
            <div><div className="topic-area">{t.area}</div>{t.origin==="No planificado"&&<div className="origin-tag">No planificado</div>}<div className={statusClass(t.status)} style={{marginTop:6}}>{t.status}</div></div>
            <div className="manage-topic-content">{editingId===t.id?<><input className="edit-title-input" value={editTitle} onChange={e=>setEditTitle(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")saveTitle(t.id);if(e.key==="Escape"){setEditingId(null);setEditTitle("");}}} autoFocus/><div className="topic-actions"><button className="text-action save" onClick={()=>saveTitle(t.id)} disabled={!editTitle.trim()||actionId===t.id}>{actionId===t.id?"Guardando…":"Guardar"}</button><button className="text-action" onClick={()=>{setEditingId(null);setEditTitle("");}}>Cancelar</button></div></>:<><div className="topic-title">{t.title}</div><div className="topic-actions"><button className="text-action" onClick={()=>beginEdit(t)}>Editar texto</button><button className="text-action delete" onClick={()=>deleteTopic(t)} disabled={actionId===t.id}>{actionId===t.id?"Eliminando…":"Eliminar"}</button></div></>}</div>
            <div className="quick-status">{STATUSES.map(s=><button key={s} className={t.status===s?"selected":""} onClick={()=>setStatus(t.id,s)}>{s}</button>)}</div>
          </div>)}
        </div>):<div className="empty">Todavía no hay temas para esta semana.</div>}
      </section>
    </main>
  </div>;
}
