/* Palestra A·B — app.
   Dipende da data.js (DAYS, WARM, FIELDS, rotationFor, nextSessionFrom, WD_IT, PHRASES_*, yt).
   Dati: localStorage (sedute salvate, bozze, coda di sincronizzazione) + Supabase per
   sincronizzare tra dispositivi e per le notifiche delle 16:55. */
"use strict";
(function(){

/* ========================================================================== utilità */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function lsGet(k){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }
const isoOf = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const todayISO = isoOf(new Date());
const dateObj = iso => new Date(iso+"T12:00:00");
const fmtDate = iso => { try{ return dateObj(iso).toLocaleDateString("it-IT",{day:"numeric",month:"short",year: iso.slice(0,4)===todayISO.slice(0,4)?undefined:"numeric"}); }catch(e){ return iso; } };
const fmtDay = iso => { try{ return dateObj(iso).toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"}); }catch(e){ return iso; } };
const fmtNum = x => String(x).replace(".",",");
const parseNum = s => { const n = parseFloat(String(s??"").trim().replace(",",".")); return Number.isFinite(n) ? n : NaN; };
const reduced = (()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } })();

const toastsEl = $("#toasts");
function toast(msg, ms){
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  toastsEl.appendChild(t);
  while(toastsEl.children.length > 2) toastsEl.firstChild.remove();
  setTimeout(()=>t.remove(), ms || 3200);
}

/* ========================================================================== figure */
const R = Math.PI/180;
const vec = (l,a)=>[l*Math.cos(a*R), l*Math.sin(a*R)];
const add = (p,q)=>[p[0]+q[0], p[1]+q[1]];
const LEN = {torso:26, head:8.5, thigh:20, shin:19, foot:6, upper:13, fore:12};
function solve(p){
  const J = {};
  J.P = [0,0];
  J.N = vec(LEN.torso, p.t);
  J.H = add(J.N, vec(LEN.head, p.h ?? p.t));
  const off = p.off || [-2.5,0];
  const leg = l=>{ const K=vec(LEN.thigh,l[0]); const A=add(K,vec(LEN.shin,l[1])); const T=add(A,vec(LEN.foot,l[2]||0)); return [K,A,T]; };
  [J.K1,J.A1,J.T1] = leg(p.l1);
  if(p.l2){ [J.K2,J.A2,J.T2] = leg(p.l2); J.P2 = J.P; }
  else { J.P2=add(J.P,off); J.K2=add(J.K1,off); J.A2=add(J.A1,off); J.T2=add(J.T1,off); }
  const arm = a=>{ let ua=a[0], fa=a[1]; if(p.rel){ ua+=p.t; fa+=p.t; } const E=add(J.N,vec(LEN.upper,ua)); return [E, add(E,vec(LEN.fore,fa))]; };
  [J.E1,J.W1] = arm(p.a1);
  if(p.a2){ [J.E2,J.W2] = arm(p.a2); J.N2 = J.N; }
  else { J.N2=add(J.N,off); J.E2=add(J.E1,off); J.W2=add(J.W1,off); }
  const anc = J[p.anchor||"P"], at = p.at || [60,52];
  const dx = at[0]-anc[0], dy = at[1]-anc[1];
  for(const k in J) J[k] = [J[k][0]+dx, J[k][1]+dy];
  return J;
}
function lerp(a,b,u){
  if(typeof a==="number" && typeof b==="number") return a+(b-a)*u;
  if(Array.isArray(a) && Array.isArray(b)) return a.map((x,i)=>lerp(x,b[i],u));
  if(a && typeof a==="object" && b && typeof b==="object"){ const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])) o[k]= (k in a && k in b) ? lerp(a[k],b[k],u) : (k in a ? a[k] : b[k]); return o; }
  return a;
}
const NS = "http://www.w3.org/2000/svg";
function el(tag, attrs, parent){ const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; }
const pts = arr => arr.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
function buildPose(g, def){
  const back = el("g",{},g), body = el("g",{},g), front = el("g",{},g);
  const farCls = def.front ? "near" : "far";
  const far1 = el("polyline",{class:farCls},body), far2 = el("polyline",{class:farCls},body);
  const torso = el("line",{class:"torso"},body), head = el("circle",{class:"head",r:5.4},body);
  const near1 = el("polyline",{class:"near"},body), near2 = el("polyline",{class:"near"},body);
  const dyn = [];
  for(const pr of def.props||[]){
    if(pr.k==="rect"||pr.k==="line") continue;
    const layer = pr.back ? back : front;
    if(pr.k==="plate"||pr.k==="wheel"){ const c=el("circle",{class:"plate",r:pr.r||8},layer); const hb=el("circle",{class:"hub",r:pr.k==="wheel"?1.4:1.8},layer); dyn.push(J=>{const p=add(J[pr.j],[pr.dx||0,pr.dy||0]); for(const e of [c,hb]){e.setAttribute("cx",p[0].toFixed(1)); e.setAttribute("cy",p[1].toFixed(1));}}); }
    else if(pr.k==="db"){ const c=el("rect",{class:"plate",width:7,height:5,rx:1.6},layer); dyn.push(J=>{const p=add(J[pr.j],[pr.dx||0,pr.dy||0]); c.setAttribute("x",(p[0]-3.5).toFixed(1)); c.setAttribute("y",(p[1]-2.5).toFixed(1));}); }
    else if(pr.k==="pad"){ const c=el("circle",{class:"plate",r:pr.r||3},layer); dyn.push(J=>{const p=add(J[pr.j],[pr.dx||0,pr.dy||0]); c.setAttribute("cx",p[0].toFixed(1)); c.setAttribute("cy",p[1].toFixed(1));}); }
    else if(pr.k==="box"){ const c=el("rect",{class:"plate",width:pr.w,height:pr.h,rx:1.2},layer); dyn.push(J=>{const p=add(J[pr.j],[pr.dx||0,pr.dy||0]); c.setAttribute("x",(p[0]-pr.w/2).toFixed(1)); c.setAttribute("y",(p[1]-pr.h/2).toFixed(1));}); }
    else if(pr.k==="jline"){ const l=el("line",{class:"eql","stroke-width":pr.sw||3},layer); dyn.push(J=>{ const a=J[pr.a], b=J[pr.b]; const dx=b[0]-a[0], dy=b[1]-a[1]; const L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L, e=pr.ext||0, o=pr.off||[0,0]; l.setAttribute("x1",(a[0]-ux*e+o[0]).toFixed(1)); l.setAttribute("y1",(a[1]-uy*e+o[1]).toFixed(1)); l.setAttribute("x2",(b[0]+ux*e+o[0]).toFixed(1)); l.setAttribute("y2",(b[1]+uy*e+o[1]).toFixed(1)); }); }
    else if(pr.k==="cable"){ const l=el("line",{class:"cable",x1:pr.from[0],y1:pr.from[1]},back); el("circle",{class:"plate",cx:pr.from[0],cy:pr.from[1],r:2},back); dyn.push(J=>{const p=J[pr.j]; l.setAttribute("x2",p[0].toFixed(1)); l.setAttribute("y2",p[1].toFixed(1));}); }
  }
  return function(pose){
    const J = solve(pose);
    far1.setAttribute("points", pts([J.P2,J.K2,J.A2,J.T2]));
    far2.setAttribute("points", pts([J.N2,J.E2,J.W2]));
    torso.setAttribute("x1",J.P[0].toFixed(1)); torso.setAttribute("y1",J.P[1].toFixed(1));
    torso.setAttribute("x2",J.N[0].toFixed(1)); torso.setAttribute("y2",J.N[1].toFixed(1));
    head.setAttribute("cx",J.H[0].toFixed(1)); head.setAttribute("cy",J.H[1].toFixed(1));
    near1.setAttribute("points", pts([J.P,J.K1,J.A1,J.T1]));
    near2.setAttribute("points", pts([J.N,J.E1,J.W1]));
    for(const f of dyn) f(J);
  };
}
function svgFrame(def, cls, label){
  const svg = el("svg",{class:cls,viewBox:def.vb||"0 0 120 100",role:"img","aria-label":label});
  for(const pr of def.props||[]){
    if(pr.k==="rect") el("rect",{class:"eq",x:pr.x,y:pr.y,width:pr.w,height:pr.h,rx:pr.rx??1},svg);
    if(pr.k==="line") el("line",{class:"eql",x1:pr.x1,y1:pr.y1,x2:pr.x2,y2:pr.y2,"stroke-width":pr.sw||3},svg);
  }
  if(def.floor!==false) el("line",{class:"floor",x1:0,y1:92,x2:120,y2:92},svg);
  return svg;
}
const poses = def => [Object.assign({}, def.base, def.from), Object.assign({}, def.base, def.to)];
/** Figura ferma: posizione di partenza in trasparenza + posizione finale. */
function staticFigure(def, cls, label){
  const svg = svgFrame(def, cls, label), [p0,p1] = poses(def);
  buildPose(el("g",{class:"ghost"},svg), def)(p0);
  buildPose(el("g",{},svg), def)(p1);
  return svg;
}
const figures = [];
let raf = 0;
function animatedFigure(def, label){
  if(reduced) return staticFigure(def, "fig", label);
  const svg = svgFrame(def, "fig", label), [p0,p1] = poses(def);
  const set = buildPose(el("g",{},svg), def); set(p0);
  const f = {svg, set, p0, p1, visible:false, period:def.period||3000};
  figures.push(f);
  if(io) io.observe(svg); else f.visible = true;
  if(!raf) raf = requestAnimationFrame(tick);
  return svg;
}
function tick(now){
  raf = 0; let any = false;
  for(const f of figures){
    if(!f.visible || !f.svg.isConnected) continue; any = true;
    const ph = (now/f.period)%1;
    const s = Math.min(1, Math.max(0, (ph<0.5 ? ph : 1-ph)*2.4 - 0.1));
    f.set(lerp(f.p0, f.p1, 0.5-0.5*Math.cos(Math.PI*s)));
  }
  if(any) raf = requestAnimationFrame(tick);
}
const io = ("IntersectionObserver" in window) ? new IntersectionObserver(entries=>{
  for(const e of entries){ const f = figures.find(x=>x.svg===e.target); if(f) f.visible = e.isIntersecting; }
  if(!raf) raf = requestAnimationFrame(tick);
},{rootMargin:"60px"}) : null;

/* ========================================================================== dati locali */
const LS_SESS = "scheda-abc-sessions-v1", LS_DRAFT = "scheda-abc-draft-v1-", LS_TIMER = "palestra-timer-v1";
let sessions = (lsGet(LS_SESS)||[]).filter(s=>s && s.id && s.day && s.date);

function lastFor(exId, beforeDate){
  let best = null;
  for(const s of sessions){ if(!s.ex || !s.ex[exId] || !(s.date < beforeDate)) continue; if(!best || s.date > best.date) best = s; }
  return best ? {date:best.date, sets:best.ex[exId]} : null;
}
function fmtSets(unit, sets){
  return sets.map(s=>{
    const a=s[0], b=s[1];
    if(unit==="s") return a ? a+"\"" : "";
    if(unit==="m") return (a ? fmtNum(a)+" kg × " : "")+(b ? b+" m" : "");
    if(unit==="bw") return (a ? "+"+fmtNum(a)+" × " : "")+(b||"");
    return (a ? fmtNum(a) : "–")+(b ? " × "+b : "");
  }).filter(Boolean).join(" · ");
}
const restSec = e => { const r = String(e.rest||""); const m = /(\d+)'/.exec(r), s = /(\d+)"/.exec(r); const t = (m?+m[1]*60:0)+(s?+s[1]:0); return t || 0; };
const stepOf = e => e.unit==="s" ? 5 : /manubri|per mano/i.test(e.name+" "+e.start) ? 1 : 2.5;
/** Valori suggeriti la prima volta: carico di partenza e ripetizioni obiettivo. */
function defaultsOf(e){
  const kg = /^(\d+(?:[.,]\d+)?)\s*kg/i.exec(e.start||""), reps = /^(\d+)/.exec(e.reps||""), sec = /^(\d+)"/.exec(e.reps||"");
  if(e.unit==="s") return [sec ? sec[1] : ""];
  if(e.unit==="bw") return ["", reps ? reps[1] : ""];
  return [kg ? kg[1].replace(".",",") : "", reps ? reps[1] : ""];
}

/* ========================================================================== sincronizzazione (Supabase) */
const SB_URL = "https://siifawqmapfdybhvyeyi.supabase.co";
const SB_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpaWZhd3FtYXBmZHliaHZ5ZXlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEwMTM0ODQsImV4cCI6MjEwNjU4OTQ4NH0.DO905PmXOvOzBKVH1HJT-DPa-kDNHeDHSH78EkZdzKM"; // chiave pubblica "anon": i dati sono protetti dalle regole per riga
const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
const SB_STORAGE = "palestra-auth";
const LS_SYNC = "scheda-abc-sync-v1";
const syncMeta = Object.assign({dirty:{}, tomb:{}, bookmark:null, last:null}, lsGet(LS_SYNC)||{});
const saveMeta = () => lsSet(LS_SYNC, syncMeta);
let sb = null, sbUser = null, syncing = false, syncAgain = false, syncTimer = 0, syncErr = "", loginMsg = "";
const tms = t => t ? (Date.parse(t) || 0) : 0;
async function sbClient(){
  if(sb) return sb;
  const { createClient } = await import(SB_LIB);
  sb = createClient(SB_URL, SB_ANON, { auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:false, storageKey:SB_STORAGE } });
  sb.auth.onAuthStateChange((ev, sessione)=>{ const prima = sbUser; sbUser = sessione ? sessione.user : null; renderSync(); if(sbUser && !prima) syncSoon(100); });
  return sb;
}
const pending = () => Object.keys(syncMeta.dirty).length;
function syncStatusText(){
  if(!sbUser) return "I carichi restano su questo dispositivo. Per averli anche sugli altri, accedi in Guida → Sincronizzazione.";
  if(syncing) return "Sincronizzazione in corso…";
  if(pending() && !navigator.onLine) return "Salvato qui: si sincronizza appena torni online.";
  if(syncErr) return "Ultima sincronizzazione non riuscita: "+syncErr;
  if(pending()) return "In attesa di sincronizzazione.";
  return "Sincronizzato con il tuo account.";
}
function syncSoon(delay){ clearTimeout(syncTimer); syncTimer = setTimeout(()=>{ syncNow(); }, delay ?? 800); }
async function syncNow(){
  if(!sbUser || !sb) return;
  if(syncing){ syncAgain = true; return; }
  if(!navigator.onLine){ renderSync(); return; }
  syncing = true; renderSync();
  try{
    // 1) scarico le novità (segnalibro = ora del server, 5" di margine)
    let q = sb.from("palestra_sedute").select("id,scheda,data,esercizi,salvata_il,eliminata,sincronizzato_il").order("sincronizzato_il",{ascending:true}).limit(1000);
    if(syncMeta.bookmark) q = q.gt("sincronizzato_il", new Date(tms(syncMeta.bookmark)-5000).toISOString());
    const { data:rows, error:e1 } = await q; if(e1) throw e1;
    let changed = false;
    for(const r of rows||[]){
      if(!syncMeta.bookmark || tms(r.sincronizzato_il) > tms(syncMeta.bookmark)) syncMeta.bookmark = r.sincronizzato_il;
      const loc = sessions.find(s=>s.id===r.id);
      const locT = loc ? tms(loc.savedAt) : tms(syncMeta.tomb[r.id]);
      if(locT && locT >= tms(r.salvata_il)) continue;
      if(r.eliminata){ if(loc){ sessions = sessions.filter(s=>s.id!==r.id); changed = true; } syncMeta.tomb[r.id] = r.salvata_il; }
      else { sessions = sessions.filter(s=>s.id!==r.id).concat([{id:r.id, day:r.scheda, date:r.data, ex:r.esercizi||{}, savedAt:r.salvata_il}]); delete syncMeta.tomb[r.id]; changed = true; }
      delete syncMeta.dirty[r.id];
    }
    if(changed){ lsSet(LS_SESS, sessions); onSessions(); }
    // 2) invio le modifiche fatte qui
    const ids = Object.keys(syncMeta.dirty);
    if(ids.length){
      const versione = {};
      const righe = ids.map(id=>{
        const s = sessions.find(x=>x.id===id);
        if(s){ versione[id] = s.savedAt; return {user_id:sbUser.id, id, scheda:s.day, data:s.date, esercizi:s.ex||{}, salvata_il:s.savedAt||new Date().toISOString(), eliminata:false}; }
        const t = syncMeta.tomb[id] || new Date().toISOString(); versione[id] = t;
        const m = /^([a-z]+)-(\d{4}-\d{2}-\d{2})$/.exec(id) || [null,"a",todayISO];
        return {user_id:sbUser.id, id, scheda:m[1], data:m[2], esercizi:{}, salvata_il:t, eliminata:true};
      });
      const { error:e2 } = await sb.from("palestra_sedute").upsert(righe, {onConflict:"user_id,id"});
      if(e2) throw e2;
      for(const id of ids){ const s = sessions.find(x=>x.id===id); const now = s ? s.savedAt : syncMeta.tomb[id]; if(now===versione[id]) delete syncMeta.dirty[id]; }
    }
    syncMeta.last = new Date().toISOString(); syncErr = "";
  }catch(e){
    const m = (e && (e.message||e.error_description)) || String(e);
    syncErr = /fetch|network|load failed/i.test(m) ? "rete non raggiungibile" : /jwt|token|auth/i.test(m) ? "accesso scaduto, entra di nuovo" : m;
  }finally{
    saveMeta(); syncing = false; renderSync();
    if(syncAgain){ syncAgain = false; syncSoon(300); }
  }
}
function saveSession(doc){
  sessions = sessions.filter(s=>s.id!==doc.id).concat([doc]); lsSet(LS_SESS, sessions);
  syncMeta.dirty[doc.id] = 1; delete syncMeta.tomb[doc.id]; saveMeta();
  onSessions(); syncSoon();
}
function deleteSession(id){
  sessions = sessions.filter(s=>s.id!==id); lsSet(LS_SESS, sessions);
  syncMeta.tomb[id] = new Date().toISOString(); syncMeta.dirty[id] = 1; saveMeta();
  onSessions(); syncSoon();
}

/* ========================================================================== stato delle sedute */
const main = $("#main");
const views = {};          // "a" | "b" | "guida" -> <section>
const state = {};          // giorno -> {date, done:{exId:[bool]}, startedAt}
let current = null;

function freshState(day){
  const d = lsGet(LS_DRAFT+day);
  if(d && d.date) return {date:d.date, done:d.done||{}, startedAt:d.startedAt||null, draftEx:d.ex||{}};
  return {date:todayISO, done:{}, startedAt:null, draftEx:null};
}
const exOf = day => DAYS[day].ex;
const fieldsOf = e => FIELDS[e.unit];
const inputOf = (day, e, s, fi) => document.getElementById(`in-${day}-${e.id}-${s}-${fi}`);

function readInputs(day){
  const out = {};
  for(const e of exOf(day)){
    const sets = []; let any = false;
    for(let s=0; s<e.sets; s++){
      const row = [];
      for(let fi=0; fi<fieldsOf(e).length; fi++){ const v = (inputOf(day,e,s,fi).value||"").trim().replace(",","."); row.push(v); if(v) any = true; }
      sets.push(row);
    }
    if(any){ while(sets.length && sets[sets.length-1].every(x=>!x)) sets.pop(); out[e.id] = sets; }
  }
  return out;
}
function fillInputs(day, ex){
  for(const e of exOf(day)){
    const sets = (ex && ex[e.id]) || [];
    for(let s=0; s<e.sets; s++) for(let fi=0; fi<fieldsOf(e).length; fi++){
      const v = sets[s] && sets[s][fi]; inputOf(day,e,s,fi).value = v ? fmtNum(v) : "";
    }
  }
}
const draftTimers = {};
function saveDraft(day){ const st = state[day]; lsSet(LS_DRAFT+day, {date:st.date, ex:readInputs(day), done:st.done, startedAt:st.startedAt}); }
function saveDraftSoon(day){ clearTimeout(draftTimers[day]); draftTimers[day] = setTimeout(()=>saveDraft(day), 500); }
function markStarted(day){ if(!state[day].startedAt){ state[day].startedAt = Date.now(); } }

/* ========================================================================== viste delle sedute */
function weekHtml(){
  const r = rotationFor(todayISO), pos = {1:0,3:1,5:2}[r.wd];
  return `<span class="week">Settimana ${r.pattern.map((k,i)=>`<span class="disc ${k}${i===pos?" now":""}">${k.toUpperCase()}</span>`).join("")}</span>`;
}
function eyebrow(day){
  const r = rotationFor(todayISO);
  if(r.today === day) return `Oggi, ${WD_IT[r.wd]}`;
  if(r.today) return `Oggi tocca la seduta ${r.today.toUpperCase()}`;
  const n = nextSessionFrom(todayISO);
  if(!n) return "";
  const quando = n.inDays===1 ? "domani" : WD_IT[n.wd];
  return n.day===day ? `Prossima: ${quando}` : `Oggi riposo · prossima ${n.day.toUpperCase()} ${quando}`;
}
function targetHtml(e){
  const parts = [`<b>${e.sets} × ${esc(e.reps)}</b>`];
  if(restSec(e)) parts.push(`rec ${esc(e.rest)}`);
  if(e.rir) parts.push(esc(e.rir));
  return parts.join(" · ");
}
function setsHtml(day, e){
  const F = fieldsOf(e), two = F.length > 1;
  let h = `<div class="srow hdr" aria-hidden="true"><span></span><span class="fld">${esc(F[0][0])}</span><span class="fld">${two?esc(F[1][0]):""}</span><span></span></div>`;
  for(let s=0; s<e.sets; s++){
    const inp = fi => `<label class="fld"><input id="in-${day}-${e.id}-${s}-${fi}" data-fi="${fi}" inputmode="${F[fi][2]}" autocomplete="off" enterkeyhint="next" aria-label="Serie ${s+1}, ${esc(F[fi][1])}"></label>`;
    h += `<div class="srow" data-s="${s}"><span class="i">${s+1}</span>
      <div class="step"><button type="button" data-step="-1" aria-label="Meno ${esc(F[0][1])}">−</button>${inp(0)}<button type="button" data-step="1" aria-label="Più ${esc(F[0][1])}">+</button></div>
      ${two ? `<span class="reps">${inp(1)}</span>` : "<span></span>"}
      <button type="button" class="ck" aria-pressed="false" aria-label="Serie ${s+1} fatta"></button></div>`;
  }
  return h;
}
function cardHtml(day, e){
  return `<article class="card" data-ex="${e.id}">
    <button type="button" class="card-head" aria-expanded="false" aria-controls="det-${day}-${e.id}">
      <span class="thumb-slot"></span>
      <span class="ttl"><span class="name"><span class="num">${esc(e.n)}</span><span>${esc(e.name)}</span></span><span class="target">${targetHtml(e)}</span></span>
      <span class="chev" aria-hidden="true"></span>
    </button>
    <div class="details" id="det-${day}-${e.id}" hidden></div>
    <p class="last"></p>
    <div class="sets">${setsHtml(day, e)}</div>
    <div class="card-foot"><button type="button" class="link" data-act="repeat" hidden>Come l'ultima volta</button></div>
  </article>`;
}
function renderDay(day){
  const D = DAYS[day];
  state[day] = freshState(day);
  const v = document.createElement("section");
  v.className = "view"; v.dataset.day = day; v.id = "view-"+day; v.hidden = true;
  v.innerHTML = `
    <div class="hero">
      <div class="hero-plate" aria-hidden="true">${day.toUpperCase()}</div>
      <p class="focus eyebrow"></p>
      <h2>${esc(D.name)}</h2>
      <div class="meta">
        <label class="pill date"><span class="date-lbl"></span><input type="date" id="date-${day}" aria-label="Data della seduta"></label>
        ${weekHtml()}
        <span class="pill syncpill"></span>
      </div>
      <p class="focus" style="grid-column:1/-1;margin-top:6px">${esc(D.focus)}</p>
    </div>
    <details class="block"><summary>Riscaldamento · 8–10'</summary><div class="inner"><ul class="warm">${WARM.map(w=>`<li><span>${esc(w[0])}</span>${w[2]?`<a class="vid" href="${yt(w[2])}" target="_blank" rel="noopener">Video</a>`:""}<span class="w-dose">${esc(w[1])}</span></li>`).join("")}</ul></div></details>
    ${D.ex.map(e=>cardHtml(day,e)).join("")}
    <details class="block hist-block"><summary>Storico</summary><div class="inner"><ul class="hist"></ul></div></details>
    <div class="view-foot"><button type="button" class="link" data-act="clear">Svuota i campi di questa seduta</button></div>`;
  main.appendChild(v); views[day] = v;
  // miniature ferme: leggere da disegnare, una sola volta
  for(const e of D.ex){ const slot = $(`[data-ex="${e.id}"] .thumb-slot`, v); slot.replaceWith(staticFigure(e.fig, "fig thumb", e.name)); }
  v.querySelector(".eyebrow").textContent = eyebrow(day);
  const st = state[day];
  $("#date-"+day, v).value = st.date;
  if(st.draftEx) fillInputs(day, st.draftEx);
  else { const saved = sessions.find(s=>s.id===day+"-"+st.date); if(saved) fillInputs(day, saved.ex); }
  delete st.draftEx;
  wireDay(day, v);
  refreshDay(day);
  renderSync();
}
function refreshDay(day){
  updateDateLabel(day); refreshLast(day); renderDone(day); renderHistory(day);
}
function updateDateLabel(day){
  const st = state[day], lbl = $(".date-lbl", views[day]);
  lbl.textContent = (st.date===todayISO ? "Oggi · " : "") + fmtDay(st.date);
}
function refreshLast(day){
  const v = views[day]; if(!v) return;
  for(const e of exOf(day)){
    const card = $(`[data-ex="${e.id}"]`, v), last = lastFor(e.id, state[day].date), F = fieldsOf(e), def = defaultsOf(e);
    $(".last", card).innerHTML = last ? `Ultima volta, ${esc(fmtDate(last.date))}: <b>${esc(fmtSets(e.unit,last.sets))}</b>` : `Prima volta: parti da <b>${esc(e.start)}</b>`;
    $("[data-act=repeat]", card).hidden = !last;
    for(let s=0; s<e.sets; s++){
      const src = last ? (last.sets[Math.min(s,last.sets.length-1)]||[]) : def;
      for(let fi=0; fi<F.length; fi++) inputOf(day,e,s,fi).placeholder = src[fi] ? fmtNum(src[fi]) : "";
    }
  }
}
function renderDone(day){
  const v = views[day]; if(!v) return;
  const st = state[day];
  for(const e of exOf(day)){
    const card = $(`[data-ex="${e.id}"]`, v), flags = st.done[e.id] || [];
    $$(".srow[data-s]", card).forEach((row,s)=>{ const on = !!flags[s]; row.classList.toggle("done", on); $(".ck",row).setAttribute("aria-pressed", String(on)); });
    card.classList.toggle("done", flags.filter(Boolean).length >= e.sets);
  }
  if(day===current) renderProgress();
}
function renderHistory(day){
  const v = views[day]; if(!v) return;
  const ul = $(".hist", v);
  const mine = sessions.filter(s=>s.day===day).sort((a,b)=>a.date<b.date?1:-1);
  $(".hist-block>summary", v).textContent = `Storico seduta ${day.toUpperCase()} (${mine.length})`;
  if(!mine.length){ ul.innerHTML = `<li class="empty">Ancora nessuna seduta salvata.</li>`; return; }
  ul.innerHTML = mine.map(s=>`<li data-id="${esc(s.id)}"><span class="hd">${esc(fmtDate(s.date))}</span><span class="hs">${Object.keys(s.ex||{}).length} esercizi</span><button type="button" class="btn small" data-h="open">Apri</button><button type="button" class="btn small danger" data-h="del">Elimina</button></li>`).join("");
}
function onSessions(){ for(const d of ["a","b"]) if(views[d]){ refreshLast(d); renderHistory(d); } }

function openDetails(day, e, card){
  const det = $(".details", card), head = $(".card-head", card);
  const open = det.hidden;
  if(open && !det.childElementCount){
    det.appendChild(animatedFigure(e.fig, "Esecuzione: "+e.name));
    det.insertAdjacentHTML("beforeend", `
      <div class="chips"><span class="chip"><span class="k">partenza</span>${esc(e.start)}</span>${e.rir?`<span class="chip">${esc(e.rir)}</span>`:""}<span class="chip"><span class="k">rec</span>${esc(e.rest)}</span></div>
      <p class="note">${esc(e.note)}</p>
      <a class="vid" href="${yt(e.q)}" target="_blank" rel="noopener">Guarda i video</a>`);
  }
  det.hidden = !open; card.classList.toggle("open", open); head.setAttribute("aria-expanded", String(open));
}
function wireDay(day, v){
  v.addEventListener("click", ev=>{
    const t = ev.target;
    const card = t.closest(".card"), e = card && exOf(day).find(x=>x.id===card.dataset.ex);
    if(t.closest(".card-head")){ openDetails(day, e, card); return; }
    const stepBtn = t.closest("[data-step]");
    if(stepBtn){
      const row = stepBtn.closest(".srow"), inp = $("input[data-fi='0']", row);
      const base = parseNum(inp.value), ph = parseNum(inp.placeholder);
      const start = Number.isFinite(base) ? base : (Number.isFinite(ph) ? ph : 0);
      const val = Math.max(0, Math.round((start + (+stepBtn.dataset.step)*stepOf(e))*100)/100);
      inp.value = fmtNum(val); onEdit(day); return;
    }
    const ck = t.closest(".ck");
    if(ck){ toggleDone(day, e, ck.closest(".srow")); return; }
    if(t.closest("[data-act=repeat]")){
      const last = lastFor(e.id, state[day].date); if(!last) return;
      for(let s=0; s<e.sets; s++){ const src = last.sets[Math.min(s,last.sets.length-1)]||[]; fieldsOf(e).forEach((f,fi)=>{ inputOf(day,e,s,fi).value = src[fi] ? fmtNum(src[fi]) : ""; }); }
      onEdit(day); toast("Valori dell'ultima volta inseriti: correggi solo quello che cambia."); return;
    }
    if(t.closest("[data-act=clear]")){
      if(t.dataset.confirm){ fillInputs(day,{}); state[day].done = {}; state[day].startedAt = null; lsDel(LS_DRAFT+day); renderDone(day); toast("Campi svuotati."); delete t.dataset.confirm; t.textContent = "Svuota i campi di questa seduta"; }
      else { t.dataset.confirm = "1"; t.textContent = "Tocca di nuovo per svuotare"; setTimeout(()=>{ delete t.dataset.confirm; t.textContent = "Svuota i campi di questa seduta"; }, 3500); }
      return;
    }
    const hb = t.closest("[data-h]");
    if(hb){
      const id = hb.closest("li").dataset.id, s = sessions.find(x=>x.id===id); if(!s) return;
      if(hb.dataset.h==="open"){ setDate(day, s.date); window.scrollTo({top:0, behavior: reduced?"auto":"smooth"}); toast(`Seduta del ${fmtDate(s.date)} caricata.`); }
      else if(hb.dataset.confirm){ deleteSession(id); toast(`Seduta del ${fmtDate(s.date)} eliminata.`); }
      else { hb.dataset.confirm = "1"; hb.textContent = "Conferma"; setTimeout(()=>{ if(hb.isConnected){ delete hb.dataset.confirm; hb.textContent = "Elimina"; } }, 3500); }
    }
  });
  v.addEventListener("input", ev=>{ if(ev.target.matches(".srow input")) onEdit(day); });
  v.addEventListener("keydown", ev=>{
    if(ev.key!=="Enter" || !ev.target.matches(".srow input")) return;
    ev.preventDefault(); const all = $$(".srow input", v), i = all.indexOf(ev.target); if(all[i+1]) all[i+1].focus(); else ev.target.blur();
  });
  $("#date-"+day, v).addEventListener("change", ev=>setDate(day, ev.target.value || todayISO));
}
function onEdit(day){ markStarted(day); saveDraftSoon(day); }
function setDate(day, iso){
  const st = state[day]; st.date = iso; st.done = {}; st.startedAt = null;
  $("#date-"+day, views[day]).value = iso;
  const saved = sessions.find(s=>s.id===day+"-"+iso);
  fillInputs(day, saved ? saved.ex : {});
  saveDraft(day); refreshDay(day);
}
function toggleDone(day, e, row){
  const s = +row.dataset.s, st = state[day], flags = st.done[e.id] || (st.done[e.id] = []);
  if(flags[s]){ flags[s] = false; renderDone(day); saveDraftSoon(day); return; }
  // serie vuota: uso i valori suggeriti (ultima volta o partenza)
  const inputs = $$("input", row);
  for(const inp of inputs) if(!inp.value.trim() && inp.placeholder) inp.value = inp.placeholder;
  const need = e.unit==="bw" ? [inputs[1]] : inputs;   // nel corpo libero il +kg è facoltativo
  const empty = need.find(i=>!i.value.trim());
  if(empty){ empty.focus(); toast(e.unit==="s" ? "Scrivi i secondi della serie." : "Scrivi i valori della serie."); return; }
  flags[s] = true; markStarted(day); renderDone(day); saveDraftSoon(day);
  ensureAudio(); keepAwake();
  const fatte = flags.filter(Boolean).length;
  const sec = restSec(e);
  if(sec) startTimer(sec, fatte>=e.sets ? "Esercizio finito: recupero prima del prossimo" : null);
  if(navigator.vibrate) navigator.vibrate(15);
}

/* ========================================================================== barra in basso */
const barEl = $("#bar"), progLbl = $("#prog-lbl"), progFill = $("#prog-fill"), saveBtn = $("#save-btn");
function renderProgress(){
  if(!current || !DAYS[current]) return;
  const st = state[current]; let tot = 0, fatte = 0;
  for(const e of exOf(current)){ tot += e.sets; fatte += (st.done[e.id]||[]).filter(Boolean).length; }
  progLbl.innerHTML = `${fatte} di ${tot} serie <span>· Seduta ${current.toUpperCase()}</span>`;
  progFill.style.width = (tot ? Math.round(fatte/tot*100) : 0) + "%";
}
saveBtn.addEventListener("click", ()=>{ if(current && DAYS[current]) doSave(current); });

/* ---------- timer di recupero ---------- */
const timerEl = $("#timer"), timerT = $("#timer-t");
let timer = lsGet(LS_TIMER), timerInt = 0;
function startTimer(sec, msg){
  timer = {end: Date.now()+sec*1000, total: sec}; lsSet(LS_TIMER, timer);
  timerEl.classList.remove("end"); runTimer();
  if(msg) toast(msg, 2500);
}
function runTimer(){
  clearInterval(timerInt);
  if(!timer){ timerEl.hidden = true; return; }
  timerEl.hidden = false;
  const step = ()=>{
    const left = Math.ceil((timer.end - Date.now())/1000);
    if(left <= 0){ finishTimer(true); return; }
    timerT.textContent = Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
  };
  step(); timerInt = setInterval(step, 250);
}
function finishTimer(ring){
  clearInterval(timerInt); timer = null; lsDel(LS_TIMER);
  if(ring){
    timerT.textContent = "Via!"; timerEl.classList.add("end"); beep();
    if(navigator.vibrate) navigator.vibrate([180,80,180]);
    setTimeout(()=>{ if(!timer){ timerEl.hidden = true; timerEl.classList.remove("end"); } }, 2600);
  } else timerEl.hidden = true;
}
$("#timer-plus").addEventListener("click", ()=>{ if(timer){ timer.end += 15000; lsSet(LS_TIMER, timer); runTimer(); } });
$("#timer-skip").addEventListener("click", ()=>finishTimer(false));
let audioCtx = null;
function ensureAudio(){ try{ if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)(); if(audioCtx.state==="suspended") audioCtx.resume(); }catch(e){} }
function beep(){
  if(!audioCtx) return;
  try{
    const t0 = audioCtx.currentTime;
    for(const k of [0, .22]){
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t0+k); g.gain.exponentialRampToValueAtTime(0.25, t0+k+.02); g.gain.exponentialRampToValueAtTime(0.0001, t0+k+.16);
      o.start(t0+k); o.stop(t0+k+.18);
    }
  }catch(e){}
}
let wakeLock = null, wantAwake = false;
async function keepAwake(){
  wantAwake = true;
  try{ if("wakeLock" in navigator && !wakeLock){ wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", ()=>{ wakeLock = null; }); } }catch(e){}
}
function releaseAwake(){ wantAwake = false; try{ if(wakeLock) wakeLock.release(); }catch(e){} wakeLock = null; }

/* ---------- salvataggio e riepilogo ---------- */
function summaryOf(day, ex, startedAt){
  let serie = 0, volume = 0, esercizi = 0; const prs = [];
  const st = state[day];
  for(const e of exOf(day)){
    const rows = ex[e.id]; if(!rows) continue;
    esercizi++;
    const done = (st.done[e.id]||[]).filter(Boolean).length;
    serie += done || rows.filter(r=>r.some(Boolean)).length;
    const val = (r,i)=>parseNum(r[i]);
    if(e.unit==="kg") for(const r of rows){ const kg = val(r,0), rp = val(r,1); if(kg>0 && rp>0) volume += kg*rp; }
    // record: kg massimi (o +kg / ripetizioni / secondi) rispetto a tutte le sedute precedenti
    const col = e.unit==="s" ? 0 : e.unit==="bw" ? (rows.some(r=>val(r,0)>0) ? 0 : 1) : 0;
    const best = rs => Math.max(0, ...rs.map(r=>val(r,col)).filter(Number.isFinite));
    const now = best(rows);
    const prev = Math.max(0, ...sessions.filter(s=>s.date < st.date && s.ex && s.ex[e.id]).map(s=>best(s.ex[e.id])));
    if(now > 0 && prev > 0 && now > prev){
      const unit = e.unit==="s" ? "\"" : (e.unit==="bw" && col===1) ? " rip" : " kg";
      prs.push(`${e.name}: ${fmtNum(now)}${unit} (prima ${fmtNum(prev)}${unit})`);
    }
  }
  const min = startedAt ? Math.round((Date.now()-startedAt)/60000) : 0;
  return {serie, volume:Math.round(volume), esercizi, prs, durata: min>=5 && min<=240 ? min : null};
}
function doSave(day){
  const ex = readInputs(day);
  if(!Object.keys(ex).length){ toast("Segna almeno una serie prima di salvare."); return; }
  const st = state[day], date = st.date || todayISO;
  const sum = summaryOf(day, ex, st.startedAt);
  saveSession({id:day+"-"+date, day, date, ex, savedAt:new Date().toISOString()});
  lsDel(LS_DRAFT+day); clearTimeout(draftTimers[day]);
  finishTimer(false); releaseAwake();
  showSummary(day, date, sum);
}
function showSummary(day, date, s){
  const sh = document.createElement("div"); sh.className = "sheet"; sh.setAttribute("role","dialog"); sh.setAttribute("aria-modal","true");
  sh.innerHTML = `<div class="box">
    <h2>Seduta ${day.toUpperCase()} salvata</h2>
    <p class="note" style="margin:0">${esc(fmtDay(date))} · ${esc(syncStatusText())}</p>
    <div class="stats">
      <div class="stat"><b>${s.durata ? s.durata+"'" : "–"}</b><span>durata</span></div>
      <div class="stat"><b>${s.serie}</b><span>serie fatte</span></div>
      <div class="stat"><b>${s.volume ? s.volume.toLocaleString("it-IT") : "–"}</b><span>kg sollevati</span></div>
      <div class="stat"><b>${s.esercizi}</b><span>esercizi</span></div>
    </div>
    ${s.prs.length ? `<div><h3 style="font-size:1.15rem;margin-bottom:6px">Nuovi record</h3><ul class="prs">${s.prs.map(p=>`<li>${esc(p)}</li>`).join("")}</ul></div>` : ""}
    <button type="button" class="btn go" data-close>Chiudi</button></div>`;
  sh.style.setProperty("--day", `var(--${day})`); sh.style.setProperty("--on-day", `var(--on-${day})`);
  sh.addEventListener("click", ev=>{ if(ev.target===sh || ev.target.closest("[data-close]")) sh.remove(); });
  document.body.appendChild(sh); $("[data-close]", sh).focus();
}

/* ========================================================================== guida */
function renderGuide(){
  const v = document.createElement("section");
  v.className = "view guide"; v.id = "view-guida"; v.hidden = true;
  v.innerHTML = `
  <div class="panel">
    <h2>Come è organizzata</h2>
    <p>Due schede, A e B, su tre giorni a settimana: lunedì, mercoledì e venerdì. Le schede si alternano, quindi ogni due settimane fai tre volte A e tre volte B.</p>
    <div class="tbl"><table>
      <thead><tr><th>Settimana</th><th>Lun</th><th>Mer</th><th>Ven</th></tr></thead>
      <tbody>
        <tr><td>1ª (dal 23 nov)</td><td><span class="dot" style="background:var(--a)"></span>A</td><td><span class="dot" style="background:var(--b)"></span>B</td><td><span class="dot" style="background:var(--a)"></span>A</td></tr>
        <tr><td>2ª</td><td><span class="dot" style="background:var(--b)"></span>B</td><td><span class="dot" style="background:var(--a)"></span>A</td><td><span class="dot" style="background:var(--b)"></span>B</td></tr>
      </tbody></table></div>
    <p style="margin-top:10px">Poi si ricomincia. All'apertura l'app va sulla seduta di oggi. Se salti un giorno, fai la seduta prevista per quel giorno e prosegui con la rotazione.</p>
  </div>
  <div class="panel">
    <h2>Come si usa in palestra</h2>
    <ul class="rules">
      <li><b>✓ a fine serie:</b> segna la serie e fa partire il recupero. Se la riga è vuota usa i valori suggeriti in grigio (l'ultima volta, oppure il carico di partenza).</li>
      <li><b>− / +</b> cambiano i kg di 1 (manubri) o 2,5 (bilanciere e macchine); per il plank, i secondi di 5.</li>
      <li><b>Come l'ultima volta</b> riempie tutte le serie con i valori precedenti.</li>
      <li><b>Timer:</b> a fine recupero suona e vibra (dove il telefono lo permette). +15" allunga, Fine lo chiude. Con il timer attivo lo schermo resta acceso.</li>
      <li><b>Tocca il nome</b> di un esercizio per vedere figura animata, note di tecnica e video.</li>
      <li><b>Salva</b> a fine seduta: vedi durata, serie, kg sollevati e i record battuti.</li>
    </ul>
  </div>
  <div class="panel">
    <h2>RIR e progressione</h2>
    <p><b>RIR</b> significa ripetizioni in riserva: RIR 2 vuol dire che ti fermi quando potresti farne ancora 2.</p>
    <div class="tbl"><table>
      <thead><tr><th>Settimana</th><th>Indicazioni</th></tr></thead>
      <tbody>
        <tr><td class="n">1–2</td><td>Prendi le misure dei carichi. Lavora a RIR 3 e cura la tecnica.</td></tr>
        <tr><td class="n">3–5</td><td>Lavora a RIR 2 con la doppia progressione.</td></tr>
        <tr><td class="n">6</td><td>Scarico: stessi esercizi, serie dimezzate, carichi −10%.</td></tr>
      </tbody></table></div>
    <p style="margin-top:10px"><b>Doppia progressione:</b> prima arrivi al massimo delle ripetizioni indicate in tutte le serie, poi aumenti il carico (1–2 kg sui manubri, 2,5–5 kg su bilanciere e macchine) e riparti dal basso.</p>
  </div>
  <div class="panel">
    <h2>Regole d'oro</h2>
    <ul class="rules">
      <li><b>Ginocchio:</b> in leg press, leg extension e stacco rumeno deve restare in linea con la seconda o terza dita del piede, senza cedere verso l'interno. Un fastidio fino a 3/10 è accettabile se il giorno dopo non è peggiorato.</li>
      <li><b>Schiena:</b> prima di ogni ripetizione pesante respira e contrai l'addome, poi mantieni la schiena neutra.</li>
      <li><b>Una gamba:</b> leg curl, leg extension e leg press "a una gamba" si fanno con una gamba e poi con l'altra; segna il carico usato per una gamba.</li>
      <li><b>Tempi:</b> se sei in ritardo taglia l'ultima serie dei complementari. Non saltare il riscaldamento.</li>
    </ul>
  </div>
  <div class="panel" id="sincronizzazione">
    <h2>Sincronizzazione telefono e PC</h2>
    <p>Accedi con la <b>stessa email e password di Impegni</b>: i carichi si allineano da soli su tutti i dispositivi dove hai fatto l'accesso. Offline continui a salvare qui; le modifiche partono appena torna la rete.</p>
    <form id="sync-form" class="sync-form" novalidate>
      <label for="sync-email">Email</label>
      <input id="sync-email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" required>
      <label for="sync-pass">Password</label>
      <input id="sync-pass" type="password" autocomplete="current-password" required>
      <button class="btn go" type="submit" id="sync-login">Accedi</button>
    </form>
    <div id="sync-on" hidden>
      <p class="sync-who"></p>
      <div class="row"><button class="btn" type="button" id="sync-now">Sincronizza ora</button><button class="btn" type="button" id="sync-out">Esci</button></div>
    </div>
    <p class="state sync-state" aria-live="polite" style="margin-top:10px"></p>
    <p class="note">Password dimenticata? Reimpostala dall'app Impegni: l'account è lo stesso.</p>
  </div>
  <div class="panel" id="notifiche">
    <h2>Notifiche alle 16:55</h2>
    <p>Nei giorni di allenamento ti dice quale seduta fare, con una frase motivazionale; nei giorni di riposo ti suggerisce qualcosa di leggero. Toccando la notifica si apre la seduta del giorno.</p>
    <p class="state push-state" aria-live="polite">Controllo lo stato delle notifiche…</p>
    <div class="row"><button class="btn go" type="button" id="push-on" hidden>Attiva notifiche</button><button class="btn" type="button" id="push-test" hidden>Invia una prova</button><button class="btn" type="button" id="push-off" hidden>Disattiva</button></div>
    <details class="sub" style="margin-top:10px"><summary>In alternativa: promemoria con Comandi di iOS</summary>
      <ol class="rules" style="margin-top:8px">
        <li>In <b>Comandi → Automazione → +</b> scegli <b>Ora del giorno</b>: 16:55, settimanalmente, lunedì, mercoledì e venerdì, <b>Esegui immediatamente</b>.</li>
        <li>Azioni: <b>Testo</b> (incolla le frasi), <b>Dividi testo</b> per nuove righe, <b>Ottieni elemento da elenco</b> casuale, <b>Mostra notifica</b>.</li>
        <li>Ripeti per martedì, giovedì, sabato e domenica con le frasi di riposo.</li>
      </ol>
      <ul class="phr">${PHRASES_TRAIN.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
      <button class="btn small" type="button" data-copy="train">Copia frasi allenamento</button>
      <ul class="phr">${PHRASES_REST.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
      <button class="btn small" type="button" data-copy="rest">Copia frasi riposo</button>
    </details>
  </div>
  <div class="panel" id="backup">
    <h2>Dati e backup</h2>
    <p>Esporta un backup ogni tanto e conservalo in File o iCloud Drive: serve se cancelli l'app o cambi telefono.</p>
    <div class="row"><button class="btn" type="button" id="bk-exp">Esporta backup</button><label class="btn" for="bk-imp">Importa backup</label><input type="file" id="bk-imp" class="sr" accept="application/json,.json"></div>
  </div>`;
  main.appendChild(v); views.guida = v;
  wireGuide(v);
}
function copyText(text){
  const ok = ()=>toast("Frasi copiate: incollale nell'azione Testo di Comandi.");
  const fallback = ()=>{ const ta=document.createElement("textarea"); ta.value=text; ta.setAttribute("readonly",""); ta.style.cssText="position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(ta); ta.select(); let r=false; try{ r=document.execCommand("copy"); }catch(e){} ta.remove(); r ? ok() : toast("Non riesco a copiare: tieni premuto sulle frasi per selezionarle."); };
  try{ navigator.clipboard.writeText(text).then(ok, fallback); }catch(e){ fallback(); }
}
function wireGuide(v){
  $$("[data-copy]", v).forEach(b=>b.addEventListener("click", ()=>copyText((b.dataset.copy==="train"?PHRASES_TRAIN:PHRASES_REST).join("\n"))));
  // backup
  $("#bk-exp", v).addEventListener("click", async ()=>{
    const data = {app:"scheda-abc", version:1, exported:new Date().toISOString(), sessions, prefs:lsGet("scheda-abc-prefs-v1")||{}};
    const name = "palestra-backup-"+todayISO+".json";
    const blob = new Blob([JSON.stringify(data,null,1)], {type:"application/json"});
    try{
      const file = new File([blob], name, {type:"application/json"});
      if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:name}); toast("Backup pronto: salvalo in File o iCloud Drive."); return; }
    }catch(e){ if(e && e.name==="AbortError"){ toast("Esportazione annullata."); return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    toast("Backup scaricato: "+name);
  });
  $("#bk-imp", v).addEventListener("change", async ev=>{
    const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if(!f) return;
    try{
      const data = JSON.parse(await f.text());
      if(!data || data.app!=="scheda-abc" || !Array.isArray(data.sessions)) throw new Error("formato");
      const byId = new Map(sessions.map(s=>[s.id,s])); let added = 0;
      for(const s of data.sessions){
        if(!s || !s.id || !s.day || !s.date || typeof s.ex!=="object") continue;
        const cur = byId.get(s.id);
        if(!cur || (s.savedAt||"") > (cur.savedAt||"")){ byId.set(s.id,s); added++; syncMeta.dirty[s.id] = 1; }
      }
      sessions = [...byId.values()]; lsSet(LS_SESS, sessions); saveMeta(); syncSoon(); onSessions();
      toast(added ? `Backup importato: ${added} sedute aggiornate.` : "Backup letto: nessuna seduta nuova.");
    }catch(e){ toast("Questo file non è un backup della scheda."); }
  });
  // sincronizzazione
  $("#sync-form", v).addEventListener("submit", async ev=>{
    ev.preventDefault();
    const email = $("#sync-email").value.trim(), password = $("#sync-pass").value, btn = $("#sync-login");
    if(!email || !password){ loginMsg = "Scrivi email e password."; renderSync(); return; }
    btn.disabled = true; loginMsg = ""; $(".sync-state").textContent = "Accesso…";
    try{
      const c = await sbClient();
      const { data, error } = await c.auth.signInWithPassword({ email, password });
      if(error) throw error;
      sbUser = data.user; $("#sync-pass").value = "";
      for(const s of sessions) syncMeta.dirty[s.id] = 1;
      for(const id in syncMeta.tomb) syncMeta.dirty[id] = 1;
      syncMeta.bookmark = null; saveMeta();
      await syncNow();
    }catch(e){
      const m = (e && e.message) || String(e);
      loginMsg = /invalid login|invalid credentials/i.test(m) ? "Email o password non corrette." : /fetch|network|load failed|import/i.test(m) ? "Rete non raggiungibile: riprova quando sei online." : "Accesso non riuscito: "+m;
    }finally{ btn.disabled = false; renderSync(); }
  });
  $("#sync-now", v).addEventListener("click", ()=>syncNow());
  $("#sync-out", v).addEventListener("click", async ()=>{
    try{ if(sb) await sb.auth.signOut(); }catch(e){}
    lsDel(SB_STORAGE); sbUser = null; syncMeta.bookmark = null; saveMeta(); renderSync();
  });
  wirePush(v);
}
function renderSync(){
  const pillText = !sbUser ? "Solo su questo telefono" : syncing ? "Sincronizzo…" : (syncErr || pending()) ? "Da sincronizzare" : "Sincronizzato";
  const pillState = !sbUser ? "off" : (syncErr || pending()) ? "wait" : "ok";
  for(const p of $$(".syncpill")){ p.textContent = pillText; p.dataset.state = pillState; }
  const form = $("#sync-form"); if(!form) return;
  form.hidden = !!sbUser; $("#sync-on").hidden = !sbUser;
  if(sbUser) $(".sync-who").textContent = "Collegato come "+(sbUser.email||"utente")+".";
  const quando = syncMeta.last ? new Date(syncMeta.last).toLocaleString("it-IT",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}) : "";
  $(".sync-state").textContent = (!sbUser && loginMsg) ? loginMsg : syncStatusText() + (sbUser && quando && !syncing ? " Ultima: "+quando+"." : "");
}

/* ---------- notifiche push ---------- */
const PUSH_URL = SB_URL + "/functions/v1/palestra";
async function chiamaFunzione(body){
  const r = await fetch(PUSH_URL, {method:"POST", headers:{"Content-Type":"application/json","Authorization":"Bearer "+SB_ANON,"apikey":SB_ANON}, body:JSON.stringify(body)});
  let d = {}; try{ d = await r.json(); }catch(e){}
  if(!r.ok) throw new Error(d.errore || ("errore "+r.status));
  return d;
}
const b64u = s => { const pad="=".repeat((4-s.length%4)%4); const raw=atob((s+pad).replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from(raw,c=>c.charCodeAt(0)); };
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => navigator.standalone===true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
async function iscrizione(){ try{ const reg = await navigator.serviceWorker.getRegistration(); return reg && reg.pushManager ? await reg.pushManager.getSubscription() : null; }catch(e){ return null; } }
function wirePush(v){
  const st = $(".push-state",v), on = $("#push-on",v), test = $("#push-test",v), off = $("#push-off",v);
  async function aggiorna(msg){
    on.hidden = test.hidden = off.hidden = true;
    if(!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)){
      st.textContent = isIOS && !standalone() ? "Per attivarle apri la Palestra dall'icona nella schermata Home, non da Safari." : "Questo browser non supporta le notifiche push."; return;
    }
    if(Notification.permission==="denied"){ st.textContent = "Notifiche bloccate. Riattivale in Impostazioni → Notifiche → Palestra."; return; }
    const sub = await iscrizione();
    if(sub){ st.textContent = msg || "Attive su questo telefono: alle 16:55 arriva il promemoria."; test.hidden = false; off.hidden = false; }
    else { st.textContent = msg || "Non attive su questo telefono."; on.hidden = false; }
  }
  on.addEventListener("click", async ()=>{
    const permesso = Notification.requestPermission(); // subito, dentro il tocco: iOS lo richiede
    on.disabled = true; st.textContent = "Attivazione…";
    try{
      if(await permesso !== "granted"){ await aggiorna("Permesso non concesso: senza, le notifiche non possono arrivare."); return; }
      const reg = await navigator.serviceWorker.ready;
      const { chiave } = await chiamaFunzione({chiavePubblica:true});
      const vecchia = await reg.pushManager.getSubscription(); if(vecchia){ try{ await vecchia.unsubscribe(); }catch(e){} }
      const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64u(chiave)});
      await chiamaFunzione({iscrivi:sub.toJSON(), dispositivo:navigator.userAgent});
      await aggiorna("Notifiche attivate. Tocca «Invia una prova» per controllare.");
    }catch(e){ await aggiorna("Attivazione non riuscita: "+e.message); }
    finally{ on.disabled = false; }
  });
  test.addEventListener("click", async ()=>{
    test.disabled = true;
    try{ const sub = await iscrizione(); if(!sub) throw new Error("questo telefono non è iscritto"); await chiamaFunzione({prova:true, endpoint:sub.endpoint}); st.textContent = "Prova inviata: arriva entro pochi secondi."; }
    catch(e){ st.textContent = "Prova non riuscita: "+e.message; }
    finally{ test.disabled = false; }
  });
  off.addEventListener("click", async ()=>{
    off.disabled = true;
    try{ const sub = await iscrizione(); if(sub){ try{ await chiamaFunzione({disiscrivi:sub.endpoint}); }catch(e){} await sub.unsubscribe(); } await aggiorna("Notifiche disattivate su questo telefono."); }
    catch(e){ st.textContent = "Non riesco a disattivarle: "+e.message; }
    finally{ off.disabled = false; }
  });
  aggiorna();
}

/* ========================================================================== navigazione */
function route(){
  const h = (location.hash||"").replace("#","");
  const fallback = rotationFor(todayISO).today || (nextSessionFrom(todayISO)||{}).day || "a";
  const key = ["a","b","guida"].includes(h) ? h : fallback;
  if(key==="guida"){ if(!views.guida) renderGuide(); }
  else if(!views[key]) renderDay(key);
  for(const k in views) views[k].hidden = k!==key;
  current = key;
  document.body.dataset.day = DAYS[key] ? key : "";
  barEl.hidden = !DAYS[key];
  $$(".tabs a").forEach(a=>{ if(a.dataset.key===key) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  renderProgress(); renderSync();
}
window.addEventListener("hashchange", ()=>{ route(); window.scrollTo(0,0); });
route();
if(timer && timer.end > Date.now()) runTimer(); else { timer = null; lsDel(LS_TIMER); }

/* ========================================================================== avvio, ritorno in primo piano */
document.addEventListener("visibilitychange", ()=>{
  if(document.visibilityState==="visible"){
    if(timer) runTimer();
    if(wantAwake) keepAwake();
    syncSoon(300);
  } else {
    for(const d in state) if(views[d]) saveDraft(d);
  }
});
window.addEventListener("pagehide", ()=>{ for(const d in state) if(views[d]) saveDraft(d); });
window.addEventListener("online", ()=>syncSoon(300));
setInterval(()=>{ if(sbUser && document.visibilityState==="visible") syncNow(); }, 60000);

// La libreria di sincronizzazione si carica solo se su questo dispositivo è già stato fatto l'accesso.
let hasSession = false; try{ hasSession = !!localStorage.getItem(SB_STORAGE); }catch(e){}
if(hasSession){
  (async ()=>{
    try{
      const c = await sbClient();
      const { data } = await c.auth.getSession();
      sbUser = data && data.session ? data.session.user : null; renderSync();
      if(sbUser) syncNow();
    }catch(e){ if(navigator.onLine){ syncErr = "servizio di sincronizzazione non raggiungibile"; renderSync(); } }
  })();
}

// Notifiche: a ogni apertura ri-registro l'iscrizione, se Apple l'ha rinnovata il server resta aggiornato.
iscrizione().then(sub=>{ if(sub && navigator.onLine) chiamaFunzione({iscrivi:sub.toJSON(), dispositivo:navigator.userAgent}).catch(()=>{}); });

/* ========================================================================== aggiornamenti dell'app */
if("serviceWorker" in navigator){
  let updateAsked = false, reloading = false;   // ricarico solo se l'aggiornamento l'ha chiesto chi usa l'app
  navigator.serviceWorker.addEventListener("controllerchange", ()=>{ if(!updateAsked || reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register("sw.js").then(reg=>{
    const offer = w=>{
      if(!w || !navigator.serviceWorker.controller || $(".update")) return;
      const b = document.createElement("div"); b.className = "update"; b.setAttribute("role","status");
      b.innerHTML = `<span>Nuova versione dell'app</span><button type="button">Aggiorna</button>`;
      $("button", b).addEventListener("click", ()=>{ for(const d in state) if(views[d]) saveDraft(d); updateAsked = true; w.postMessage({type:"SKIP_WAITING"}); b.remove(); });
      document.body.appendChild(b);
    };
    if(reg.waiting) offer(reg.waiting);
    reg.addEventListener("updatefound", ()=>{ const w = reg.installing; if(w) w.addEventListener("statechange", ()=>{ if(w.state==="installed") offer(w); }); });
    document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible") reg.update().catch(()=>{}); });
  }).catch(()=>{});
}
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
})();
