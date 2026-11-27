/* ---------- vistas del centro ---------- */
const NAVG=[
  {g:"",items:[["inicio","Inicio"],["asistente","Asistente"]]},
  {g:"Alumnado",items:[["alumnos","Alumnos"],["clases","Clases"],["protocolos","Protocolos"]]},
  {g:"Agenda",items:[["calendario","Calendario"],["reuniones","Reuniones"],["guardias","Guardias"],["tareas","Tareas"]]},
  {g:"Equipo y centro",items:[["claustro","Claustro"],["documentos","Documentos"],["centro","Centro"]]}
];
const NAV=[...NAVG.flatMap(g=>g.items.map(i=>[...i,g.g])),["comunicados","Comunicados","Comunicación"],["perfil","Mi perfil","Cuenta"]];
let cur="inicio";
const pendientes=()=>C.tareas.filter(t=>!t.done).sort((a,b)=>a.d.localeCompare(b.d));
function taskRow(t){
  const late=!t.done&&t.d<TODAY;
  return `<li class="task ${t.done?"done":""}" id="row-${t.id}"><input class="cb" type="checkbox" id="tk-${t.id}" data-tarea="${t.id}" ${t.done?"checked":""} aria-label="Marcar como hecha">
   <label for="tk-${t.id}"><span class="tt">${esc(t.t)}</span><span class="due">${esc(t.w)}</span></label>
   <span class="due ${late?"late":""}">${late?"Vencida · ":""}${whenLabel(t.d)}</span></li>`;
}
function weekOf(){
  const b=pd(TODAY);const dow=b.getDay();
  const mon=dow===0?addDays(TODAY,1):dow===6?addDays(TODAY,2):addDays(TODAY,-(dow-1));
  return {mon,todayIdx:dow>=1&&dow<=5?dow-1:0};
}

/* ---------- asistente IA de Inicio ---------- */
/* Usa window.claude (solo disponible dentro de un artifact de claude.ai). Fuera, SAMPLE_FN queda en null y la app funciona como buscador. */
let SAMPLE_FN=null;
(async()=>{try{SAMPLE_FN=window.claude?await window.claude.use("sample"):null}catch(e){SAMPLE_FN=null}
  if(SAMPLE_FN&&cur==="inicio"&&!($("#hq")&&$("#hq").value))rp()})();
function aiContext(){
  return JSON.stringify({
    hoy:TODAY,usuaria:{nombre:prof.nombre,cargo:prof.cargo},centro:C.centro,
    alumnos:data.map(s=>({nombre:s.nombre,curso:s.curso,etiquetas:s.tags,alertas:s.alertas.map(a=>(a.n==="crit"?"IMPORTANTE: ":"")+a.t),basicos:s.basicos,nee:s.nee,servicios_y_salud:s.social,historial:s.hist.map(h=>({fecha:h.d,area:h.a,autor:h.w,nota:h.t,confidencial:!!h.r}))})),
    grupos:C.grupos.map(g=>({nombre:g.n,etapa:g.etapa,tutor:g.tutor,alumnos:g.al,aula:g.aula,atencion_familias:g.tf,equipo:g.eq})),
    docentes:C.docentes.map(d=>({nombre:d.n,cargo:d.cargo,especialidad:d.esp,tutoria:d.tut,correo:d.mail})),
    reuniones:C.reuniones.map(r=>({fecha:r.d,hora:r.h,titulo:r.t,tipo:r.tipo,lugar:r.lugar,convoca:r.conv,orden_del_dia:r.orden,acta:r.acta,confidencial:!!r.conf})),
    eventos:C.eventos.map(e=>({fecha:e.d,titulo:e.t,tipo:e.tipo})),
    tareas:C.tareas.map(t=>({tarea:t.t,responsable:t.w,fecha_limite:t.d,hecha:t.done})),
    ausencias:C.ausencias.map(a=>({fecha:a.d,docente:a.doc,motivo:a.mot,franjas:a.cob.map(c=>({hora:c.h,grupo:c.g,cubre:c.c}))})),
    protocolos:C.protos.map(p=>({nombre:p.t,responsable:p.resp,cuando:p.desc,pasos:p.pasos})),
    comunicados:C.comunicados.map(c=>({titulo:c.t,para:c.para,fecha:c.d,estado:c.est})),
    alertas_de_ayuda_activas:activeAlerts().map(m=>({quien:m.w,tipo:ALERT_T[m.alert.tipo],lugar:m.alert.lugar,estado:m.alert.estado,va:m.alert.por}))
  });
}
const AI_SECTIONS={inicio:"Inicio",alumnos:"Alumnos",clases:"Clases",protocolos:"Protocolos",calendario:"Calendario",reuniones:"Reuniones",guardias:"Guardias",tareas:"Tareas",claustro:"Claustro",documentos:"Documentos",centro:"Información del centro",comunicados:"Comunicados",perfil:"Mi perfil"};
const aiRules=()=>`Eres el asistente de Concodo, la herramienta interna de un centro educativo. Hablas con ${prof.nombre} (${prof.cargo}). Responde usando SOLO los datos del centro que aparecen abajo; si algo no está en los datos, dilo claramente y no inventes nada. Responde en español, breve y directo: frases cortas o una lista con guiones. Nombra a los alumnos y docentes con su nombre completo y escribe las fechas de forma legible. Sin tablas ni títulos. Hoy es ${fLong(TODAY)} (${TODAY}).

NAVEGACIÓN: Concodo tiene estas secciones: ${Object.entries(AI_SECTIONS).map(([k,v])=>k+" ("+v+")").join(", ")}. Cuando la petición implique ver, gestionar o hacer algo en una sección (por ejemplo asignar una guardia, crear o preparar una reunión, añadir un evento, marcar tareas, consultar un protocolo, editar datos del centro), termina tu respuesta con una línea que contenga exactamente [[ir:clave]] usando la clave de la sección. Si la petición trata de un alumno concreto y lo útil es abrir su ficha, termina con [[ficha:Nombre completo del alumno]]. Usa como máximo una de estas líneas y solo si de verdad ayuda; si la pregunta solo pide información, no la pongas.

DATOS DEL CENTRO (JSON):
${aiContext()}`;
function md(t){
  const lines=esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").split("\n");let out="",inL=false;
  for(let l of lines){l=l.replace(/^\s*#+\s*/,"");const m=l.match(/^\s*[-*•]\s+(.*)/);
    if(m){if(!inL){out+="<ul>";inL=true}out+=`<li>${m[1]}</li>`}else{if(inL){out+="</ul>";inL=false}if(l.trim())out+=`<p>${l}</p>`}}
  if(inL)out+="</ul>";return out;
}
function parseDir(text){
  let nav=null;
  const clean=text.replace(/\[\[\s*(ir|ficha)\s*:\s*([^\]]+)\]\]/gi,(m,k,v)=>{
    if(k.toLowerCase()==="ir"){const key=norm(v.trim());if(AI_SECTIONS[key])nav=key}
    else{const n=norm(v.trim());const st=data.find(x=>norm(x.nombre)===n)||data.find(x=>norm(x.nombre).includes(n)||n.includes(norm(x.nombre.split(" ").slice(0,2).join(" "))));if(st)nav="stu:"+st.id}
    return ""}).replace(/\[\[[^\]]*\]?$/,"").trim();
  return {clean,nav};
}
const navLabel=n=>n.startsWith("stu:")?`Abrir la ficha de ${(data.find(x=>x.id===n.slice(4))||{}).nombre||"alumno"}`:`Ir a ${AI_SECTIONS[n]}`;
function goNav(n){if(n.startsWith("stu:"))goStudent(n.slice(4));else location.hash=n}
const stuLinks=(t,skip)=>{const n=norm(t);const L=data.filter(s=>("stu:"+s.id)!==skip&&n.includes(norm(s.nombre.split(" ").slice(0,2).join(" "))));
  return L.length?`<div class="chips">${L.map(s=>`<button class="chip" data-act="stu" data-id="${s.id}">Ficha de ${esc(s.nombre)}</button>`).join("")}</div>`:""};
const curSession=()=>ui.sessions.find(x=>x.id===ui.curS);
function newSession(){const x={id:"s"+Date.now(),title:"Nueva conversación",turns:[],ts:Date.now()};ui.sessions.unshift(x);ui.curS=x.id;return x}
function saveAI(){try{localStorage.setItem("concodo-ai",JSON.stringify(ui.sessions.slice(0,20).map(x=>({...x,turns:x.turns.filter(t=>!t.pending)}))))}catch(e){}}
function turnsHTML(x){
  return x.turns.map((t,i)=>{
    if(t.role==="user")return `<div class="bub u">${esc(t.content)}</div>`;
    const last=i===x.turns.length-1;
    return `<div class="bub ai"><span class="ai-badge">${svg("spark")}Asistente</span><div class="aitext" ${last?'id="ai-last"':""}>${t.pending?'<span class="thinking">Pensando…</span>':md(t.content)}</div>${t.note?`<div class="due" style="margin-top:6px">${esc(t.note)}</div>`:""}${t.nav?`<div class="toolbar" style="margin-top:10px"><button class="btn sm primary" data-act="ai-go" data-v="${t.nav}">${esc(navLabel(t.nav))}</button></div>`:""}${!t.pending&&t.content?stuLinks(t.content,t.nav):""}</div>`}).join("");
}
const AI_EX=["¿Qué alumnos tienen alertas importantes?","Quiero cubrir las guardias de hoy","Prepárame la reunión de la CAD","Resúmeme la semana"];
function renderAsistente(){
  const x=curSession();
  return `<div class="aiview">
   <aside class="ai-hist"><button class="btn primary" data-act="ai-new" style="width:100%">${svg("plus")} Nueva conversación</button>
    <div class="ai-hl">${ui.sessions.length?ui.sessions.map(z=>`<button class="ai-hi" data-act="ai-open" data-id="${z.id}" aria-current="${z.id===ui.curS}"><span>${esc(z.title)}</span><small>${ago(z.ts)}</small></button>`).join(""):`<p class="due" style="padding:8px">Tus conversaciones aparecerán aquí.</p>`}</div></aside>
   <section class="ai-main">
    ${x&&x.turns.length?`<div class="aichat" aria-live="polite">${turnsHTML(x)}</div>`
     :`<div class="ai-empty"><span class="ai-orb">${svg("spark")}</span><h2>¿En qué te ayudo, ${esc(prof.nombre)}?</h2><p class="sub">Pregunta por alumnos, reuniones, guardias, tareas o el centro. Si hace falta, te llevo a la sección.</p><div class="qa">${AI_EX.map(e=>`<button class="qchip" data-act="ai-ex">${esc(e)}</button>`).join("")}</div></div>`}
    <form class="composer-ai ai-dock" id="aiForm">${svg("spark")}<input id="aiq" type="text" placeholder="${x&&x.turns.length?"Escribe tu mensaje…":"Escribe tu pregunta…"}" autocomplete="off" aria-label="Mensaje para el asistente" ${ui.aiBusy?"disabled":""}>
     ${ui.aiBusy?`<button type="button" class="btn sm" data-act="ai-stop">Detener</button>`:`<button class="send" aria-label="Enviar">${svg("send")}</button>`}</form>
    ${SAMPLE_FN?"":`<p class="note">El asistente no está disponible en esta vista. Desde Inicio puedes seguir buscando alumnos por nombre.</p>`}
   </section></div>`;
}
function searchGo(q){const r=results(q,null);if(r.length===1){goStudent(r[0].s.id);return}ui.al.q=q;location.hash="alumnos";if(cur==="alumnos")rp()}
function askOrSearch(q){
  if(!q){const i=$("#hq")||$("#aiq");if(i)i.focus();return}
  if(!SAMPLE_FN){searchGo(q);return}
  if(cur==="asistente"){askAI(q,curSession()||newSession());return}
  const x=newSession();cur="asistente";askAI(q,x);location.hash="asistente";
}
const AI_ERR={rate_limited:"Has hecho muchas preguntas seguidas. Espera un poco y vuelve a intentarlo.",session_expired:"Tu sesión ha caducado. Vuelve a iniciar sesión en Claude.",refused:"No puedo responder a esa pregunta. Prueba a formularla de otra manera.",empty_completion:"No he obtenido respuesta. Prueba con una pregunta más concreta.",prompt_too_large:"Hay demasiados datos para una sola pregunta.",upstream_error:"Se ha cortado la conexión. Vuelve a intentarlo."};
const scrollChat=()=>{if(cur==="asistente"){const v=$("#pageView");v.scrollTop=v.scrollHeight}};
async function askAI(q,x){
  if(ui.aiBusy)return;
  if(!x.turns.length)x.title=q.length>60?q.slice(0,57)+"…":q;
  x.ts=Date.now();ui.sessions=[x,...ui.sessions.filter(z=>z!==x)];
  x.turns.push({role:"user",content:q});const last={role:"assistant",content:"",pending:true};x.turns.push(last);
  ui.aiBusy=true;if(cur==="asistente"){rp();scrollChat()}
  const ctl=new AbortController();ui.aiCtl=ctl;
  const turns=[{role:"user",content:aiRules()},...x.turns.slice(0,-1).filter(t=>t.content&&!t.err).slice(-12).map(t=>({role:t.role,content:t.raw||t.content}))];
  const paint=()=>{const el=$("#ai-last");if(el){el.innerHTML=md(parseDir(last.raw).clean);scrollChat()}};
  try{
    const r=await SAMPLE_FN(turns,{cache:false,signal:ctl.signal,effort:"low",onText:({text})=>{last.raw=text;last.pending=false;paint()}});
    last.raw=r.text;if(r.truncated)last.note="La respuesta se ha cortado. Pregunta por algo más concreto.";
  }catch(e){
    const code=e&&e.code;last.raw=e&&e.text||"";
    if(code==="cancelled")last.note="Detenido.";
    else if(["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(code)){SAMPLE_FN=null;last.err=true;last.note="El asistente no está disponible aquí. Desde Inicio puedes seguir buscando alumnos por nombre.";}
    else{last.err=!last.raw;last.note=AI_ERR[code]||AI_ERR.upstream_error}
  }
  last.pending=false;const d=parseDir(last.raw||"");last.content=d.clean;last.nav=d.nav;
  ui.aiBusy=false;ui.aiCtl=null;saveAI();
  if(cur==="asistente"){rp();scrollChat();const i=$("#aiq");if(i&&window.innerWidth>760)i.focus()}
  if(d.nav&&!last.err&&last.note!=="Detenido."){
    const sid=x.id;
    setTimeout(()=>{if(cur==="asistente"&&ui.curS===sid&&!ui.aiBusy){toast(`${navLabel(d.nav)}. Tu conversación sigue en Asistente.`);goNav(d.nav)}},1600);
  }
}

function renderInicio(){
  const h=new Date().getHours(); const g=h<14?"Buenos días":h<21?"Buenas tardes":"Buenas noches";
  const end=addDays(TODAY,6);
  const week=[...C.reuniones.map(r=>({d:r.d,h:r.h,t:r.t,tag:r.tipo,href:"#reuniones"})),...C.eventos.map(e=>({d:e.d,t:e.t,tag:e.tipo,href:"#calendario"}))].filter(x=>x.d>=TODAY&&x.d<=end).sort(byDT);
  const al=data.flatMap(s=>s.alertas.map(a=>({s,a}))).sort((x,y)=>(x.a.n==="crit"?0:1)-(y.a.n==="crit"?0:1));
  const pend=pendientes(); const aus=C.ausencias.filter(a=>a.d===TODAY);
  const reuWeek=C.reuniones.filter(r=>r.d>=TODAY&&r.d<=end).length;
  const QA=[
    {l:"Abrir el chat",ic:"chat",act:"chat-open",n:totalUnread()},
    {l:"Reuniones de esta semana",ic:"reuniones",href:"#reuniones",n:reuWeek},
    {l:"Mis tareas",ic:"tareas",href:"#tareas",n:pend.filter(t=>t.w===prof.nombre).length},
    {l:"Guardias y ausencias de hoy",ic:"guardias",href:"#guardias",n:aus.length},
    {l:"Nueva reunión",ic:"plus",act:"new",k:"reunion"},
    {l:"Nuevo evento",ic:"plus",act:"new",k:"evento"},
    {l:"Ver las clases",ic:"clases",href:"#clases"},
    {l:"Consultar un protocolo",ic:"protocolos",href:"#protocolos"},
    {l:"Buscar a un docente",ic:"claustro",href:"#claustro"},
    {l:"Documentos del centro",ic:"documentos",href:"#documentos"},
    {l:"Pedir ayuda urgente",ic:"alerta",act:"help",crit:1}
  ];
  const chip=a=>{const inner=`${svg(a.ic)}<span>${a.l}</span>${a.n?`<span class="qn">${a.n}</span>`:""}`;
    return a.href?`<a class="qchip" href="${a.href}">${inner}</a>`:`<button class="qchip ${a.crit?"crit":""}" data-act="${a.act}" ${a.k?`data-k="${a.k}"`:""}>${inner}</button>`};
  return `
  <section class="ask">
    <p class="eyebrow">${cap(fLong(TODAY))}</p>
    <h2>${g}, ${esc(prof.nombre)}</h2>
    <p class="sub">${SAMPLE_FN?"Pregúntame lo que necesites o busca un alumno. Si hace falta, te llevo a la sección.":"¿Qué necesitas? Busca un alumno o elige una acción rápida."}</p>
    <div class="composer-ai">${svg(SAMPLE_FN?"spark":"search")}
      <input id="hq" type="search" placeholder="${SAMPLE_FN?"Pregunta algo o escribe el nombre de un alumno…":"Escribe el nombre de un alumno, un curso o una palabra clave…"}" autocomplete="off" aria-label="${SAMPLE_FN?"Pregunta al asistente o busca un alumno":"Buscar alumno"}">
      <button class="send" data-act="hq-go" aria-label="${SAMPLE_FN?"Enviar":"Buscar"}">${svg("send")}</button>
      <div class="sugg" id="sugg" hidden></div>
    </div>
    ${SAMPLE_FN?`<p class="aihint">Prueba: <button class="link" data-act="ai-ex">¿Qué alumnos tienen alertas importantes?</button> · <button class="link" data-act="ai-ex">Quiero cubrir las guardias de hoy</button></p>`:""}
    <div class="qa" aria-label="Acciones rápidas">${ui.sessions.length&&SAMPLE_FN?`<a class="qchip" href="#asistente">${svg("spark")}<span>Seguir la conversación</span></a>`:""}${(ui.qaMore?QA:QA.slice(0,4)).map(chip).join("")}${ui.qaMore?"":`<button class="qchip" data-act="qa-more">${svg("plus")}<span>Más acciones</span></button>`}</div>
  </section>
  ${activeAlerts().length?`<div class="alerts" style="margin-top:24px">${activeAlerts().map(m=>`<div class="alert crit"><div style="flex:1;min-width:0"><b>Ayuda urgente · ${esc(m.w)}</b>${esc(ALERT_T[m.alert.tipo])} · ${esc(m.alert.lugar)}${m.alert.por?` · Va: ${esc(m.alert.por)}`:" · Nadie ha respondido todavía"}</div><button class="btn sm" data-act="alarm-see" data-id="${m.id}">Ver</button></div>`).join("")}</div>`:""}
  <section class="daycard" aria-label="Tu día">
  <div class="dash-top"><h3 class="dash-h">Tu día</h3>
  <div class="seg daytabs" role="tablist" aria-label="Tu día">${[["semana","Próximos 7 días",week.length],["alertas","Alertas de alumnos",al.length],["tareas","Tareas pendientes",pend.length],["ausencias","Ausencias de hoy",aus.length]].map(([k,l,n])=>`<button role="tab" data-act="day-tab" data-v="${k}" aria-selected="${ui.dayTab===k}" aria-pressed="${ui.dayTab===k}">${l}${n?` <span class="qn">${n}</span>`:""}</button>`).join("")}</div></div>
  <div class="daypanel" role="tabpanel">${
    ui.dayTab==="semana"?(week.length?`<div class="hcards">${week.map(x=>`<a class="hcard" href="${x.href}"><span class="when ${x.d===TODAY?"today":""}">${whenLabel(x.d)}${x.h?` · ${x.h}`:""}</span><span class="rt">${esc(x.t)}</span><span class="tag ${tipoCls(x.tag)}">${esc(x.tag)}</span></a>`).join("")}</div><p class="more"><a class="link" href="#calendario">Ver el calendario</a></p>`:`<p class="empty">Nada previsto en los próximos 7 días.</p>`)
    :ui.dayTab==="alertas"?`<div class="hcards">${al.map(({s,a})=>`<button class="hcard" data-act="stu" data-id="${s.id}"><span class="when"><span class="sev ${a.n}"></span>${a.n==="crit"?"Importante":"A tener en cuenta"}</span><span class="rt"><b>${esc(s.nombre)}</b> · ${esc(s.curso)}</span><small>${esc(a.t)}</small></button>`).join("")}</div>`
    :ui.dayTab==="tareas"?(pend.length?`<ul class="rows hrows">${pend.map(taskRow).join("")}</ul><p class="more"><a class="link" href="#tareas">Ver todas las tareas</a></p>`:`<p class="empty">No hay tareas pendientes.</p>`)
    :(aus.length?`<div class="hcards">${aus.map(a=>`<div class="hcard" style="cursor:default"><span class="rt"><b>${esc(a.doc)}</b></span><span class="when">${esc(a.mot)}</span>${a.cob.map(c=>`<small>${c.h} · ${esc(c.g)} → ${c.c==="Por asignar"?'<span class="pill p-crit">Por asignar</span>':esc(c.c)}</small>`).join("")}</div>`).join("")}</div><p class="more"><a class="link" href="#guardias">Gestionar guardias</a></p>`:`<p class="empty">Hoy no hay ausencias registradas.</p>`)
  }</div></section>`;
}

/* ---------- acciones de fila y editor genérico ---------- */
const editBtn=(k,id,l="Editar")=>`<button class="ib" data-act="edit" data-k="${k}" data-id="${id}" aria-label="${l}" title="${l}">${svg("edit")}</button>`;
const delBtn=(k,id)=>ui.delArm===k+":"+id?`<button class="btn sm arm" data-act="del" data-k="${k}" data-id="${id}">¿Eliminar?</button>`:`<button class="ib del" data-act="del" data-k="${k}" data-id="${id}" aria-label="Eliminar" title="Eliminar">${svg("trash")}</button>`;
const rowAct=(k,id)=>`<span class="rowact">${editBtn(k,id)}${delBtn(k,id)}</span>`;
let ED=null;
function fieldHTML(f,val){
  const id="ef-"+f.k, full=(f.type==="textarea"||f.type==="multi"||f.full)?' style="grid-column:1/-1"':"";
  val=val??f.def??"";
  if(f.type==="select")return `<label${full}>${f.l}<select id="${id}">${f.options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(val)?"selected":""}>${esc(l)}</option>`}).join("")}</select></label>`;
  if(f.type==="textarea")return `<label${full}>${f.l}<textarea id="${id}" ${f.req?"required":""}>${esc(Array.isArray(val)?val.join("\n"):val)}</textarea></label>`;
  if(f.type==="multi")return `<fieldset class="mf"${full}><legend>${f.l}</legend><div class="chips">${f.options.map(o=>`<label class="chk"><input type="checkbox" name="${id}" value="${esc(o)}" ${(val||[]).includes(o)?"checked":""}> ${esc(o)}</label>`).join("")}</div></fieldset>`;
  if(f.type==="check")return `<label class="check"${full}><input type="checkbox" id="${id}" ${val?"checked":""}> ${f.l}</label>`;
  return `<label${full}>${f.l}<input id="${id}" type="${f.type||"text"}" value="${esc(val)}" ${f.req?"required":""} ${f.ph?`placeholder="${esc(f.ph)}"`:""}></label>`;
}
function openEditor(cfg){
  ED=cfg;const v=cfg.value||{};
  $("#edForm").innerHTML=`<h2 id="edTitle">${esc(cfg.title)}</h2>${cfg.help?`<p class="due" style="margin:0">${esc(cfg.help)}</p>`:""}<div class="row-a">${cfg.fields.map(f=>fieldHTML(f,v[f.k])).join("")}</div>
   <div class="acts">${cfg.onDelete?`<button type="button" class="btn ghost" id="edDel" style="margin-right:auto;color:var(--crit)">Eliminar</button>`:""}<button type="button" class="btn" id="edCancel">Cancelar</button><button class="btn primary">${cfg.saveLabel||"Guardar"}</button></div>`;
  $("#edModal").hidden=false;const f=$("#edForm input,#edForm select,#edForm textarea");if(f)f.focus();
}
function readEditor(){
  const o={};ED.fields.forEach(f=>{const id="ef-"+f.k;
    if(f.type==="multi")o[f.k]=[...document.querySelectorAll(`input[name="${id}"]:checked`)].map(x=>x.value);
    else if(f.type==="check")o[f.k]=$("#"+id).checked;
    else if(f.lines)o[f.k]=$("#"+id).value.split("\n").map(x=>x.trim()).filter(Boolean);
    else if(f.type==="number")o[f.k]=+$("#"+id).value||0;
    else o[f.k]=$("#"+id).value.trim()});
  return o;
}
const closeEditor=()=>{$("#edModal").hidden=true;ED=null};
const refreshView=()=>rp();
const GF=()=>[{k:"n",l:"Nombre del grupo",req:1,ph:"Ej.: 2º Primaria A"},{k:"etapa",l:"Etapa",type:"select",options:["Infantil","Primaria","ESO"]},{k:"tutor",l:"Tutor/a",type:"select",options:C.docentes.map(d=>d.n)},{k:"al",l:"Número de alumnos",type:"number"},{k:"aula",l:"Aula"},{k:"tf",l:"Atención a familias"},{k:"eq",l:"Equipo docente",type:"textarea"}];
const PF=()=>[{k:"t",l:"Nombre del protocolo",req:1,full:1},{k:"resp",l:"Responsable"},{k:"desc",l:"Cuándo se aplica"},{k:"pasos",l:"Pasos (uno por línea)",type:"textarea",lines:1},{k:"kw",l:"Vincular alumnos cuyo protocolo activo o medicación incluya (palabras separadas por comas)",full:1}];
const EF=()=>[{k:"d",l:"Fecha",type:"date",req:1},{k:"tipo",l:"Tipo",type:"select",options:TIPOS_EV},{k:"t",l:"Título",req:1,full:1}];
const RF=()=>[{k:"d",l:"Fecha",type:"date",req:1},{k:"h",l:"Hora",type:"time",req:1},{k:"tipo",l:"Tipo",type:"select",options:TIPOS_R},{k:"lugar",l:"Lugar",ph:"Sala, aula…"},{k:"t",l:"Título",req:1,full:1},{k:"conv",l:"Convoca"},{k:"orden",l:"Orden del día (un punto por línea)",type:"textarea",lines:1},{k:"conf",l:"Reunión confidencial",type:"check"}];
const AF=()=>[{k:"d",l:"Fecha",type:"date",req:1},{k:"doc",l:"Docente ausente",type:"select",options:C.docentes.map(d=>d.n)},{k:"mot",l:"Motivo",req:1,full:1,ph:"Formación, visita médica…"}];
const CF=()=>[{k:"n",l:"Servicio",req:1},{k:"t",l:"Teléfono o correo",req:1},{k:"d",l:"Para qué",full:1}];
const TF=()=>[{k:"names",l:"Docentes de guardia",type:"multi",options:C.docentes.map(d=>d.n)}];
const COLL={grupo:()=>C.grupos,protocolo:()=>C.protos,evento:()=>C.eventos,reunion:()=>C.reuniones,ausencia:()=>C.ausencias,contacto:()=>C.centro.contactos};
const META={
  grupo:{n:"grupo",F:GF,def:()=>({etapa:"Primaria",al:25,tutor:C.docentes[0].n}),pre:"g"},
  protocolo:{n:"protocolo",F:PF,def:()=>({pasos:[]}),pre:"p"},
  evento:{n:"evento",F:EF,def:()=>({d:TODAY,tipo:"Centro"}),pre:"e"},
  reunion:{n:"reunión",F:RF,def:()=>({d:TODAY,h:"17:00",tipo:"Claustro",conv:prof.nombre,orden:[],acta:""}),pre:"r"},
  ausencia:{n:"ausencia",F:AF,def:()=>{const {mon,todayIdx}=weekOf();return {d:addDays(mon,ui.guardDay??todayIdx),cob:[]}},pre:"x"},
  contacto:{n:"contacto",F:CF,def:()=>({}),pre:"c"}
};
const fem=k=>["reunion","ausencia"].includes(k);
function editRec(k,id){
  const M=META[k],rec=COLL[k]().find(x=>x.id===id);if(!rec)return;
  openEditor({title:`Editar ${M.n}`,fields:M.F(),value:rec,onSave:o=>{Object.assign(rec,o);return `${cap(M.n)} guardad${fem(k)?"a":"o"}`},onDelete:()=>delRec(k,id)});
}
function newRec(k){
  const M=META[k];
  openEditor({title:`${fem(k)?"Nueva":"Nuevo"} ${M.n}`,fields:M.F(),value:M.def(),saveLabel:"Crear",onSave:o=>{COLL[k]().push({id:M.pre+Date.now(),...M.def(),...o});return `${cap(M.n)} cread${fem(k)?"a":"o"}`}});
}
function delRec(k,id){
  if(k==="alumno"){data=data.filter(x=>x.id!==id);save();if(cur==="alumno")setTimeout(()=>{location.hash="alumnos"});return}
  if(k==="contacto")C.centro.contactos=C.centro.contactos.filter(x=>x.id!==id);
  else{const key={grupo:"grupos",protocolo:"protos",evento:"eventos",reunion:"reuniones",ausencia:"ausencias"}[k];C[key]=C[key].filter(x=>x.id!==id)}
  if(k==="grupo"&&ui.clase===id)ui.clase=null;
}
function editTurno(di,fi,names){
  openEditor({title:`Guardia · ${DIAS[di]} ${FRANJAS[fi]}`,help:"Marca quién está de guardia en esta franja. Se repite cada semana.",fields:TF(),value:{names},onSave:o=>{C.turnos[di+"-"+fi]=o.names;return"Guardia actualizada"}});
}

function renderClases(){
  if(ui.clase){const g=C.grupos.find(x=>x.id===ui.clase);if(g)return claseDetail(g)}
  const tot=C.grupos.reduce((a,g)=>a+g.al,0);
  const card=g=>{const st=data.filter(s=>s.curso===g.n);const nee=st.filter(s=>s.tags.includes("NEE")).length;const ss=st.filter(s=>s.tags.includes("Servicios sociales")).length;const crit=st.filter(s=>s.alertas.some(a=>a.n==="crit")).length;
    return `<button class="ccard" data-act="clase" data-id="${g.id}"><span class="cname">${esc(g.n)}</span>${prof.grupos.includes(g.id)?'<span class="pill p-ok" style="justify-self:start">Mi grupo</span>':""}<span class="cmeta">${esc(g.tutor)} · ${g.al} alumnos</span><span class="cmeta">${esc(g.aula)}</span>
    <span class="flags">${crit?`<span class="tag t-sal">Alerta ${crit}</span>`:""}${nee?`<span class="tag t-nee">NEE ${nee}</span>`:""}${ss?`<span class="tag t-ss">S. sociales ${ss}</span>`:""}${!st.length?'<span class="tag" style="color:var(--muted)">Sin fichas</span>':""}</span></button>`};
  return `<div class="pagehead"><div><h2>Clases</h2><p>${C.grupos.length} grupos · ${tot} alumnos</p></div><button class="btn primary" data-act="new" data-k="grupo">+ Nuevo grupo</button></div>`+
    ["Infantil","Primaria","ESO"].map(e=>{const G=C.grupos.filter(g=>g.etapa===e);return G.length?`<h3 class="sec">${e}</h3><div class="cgrid">${G.map(card).join("")}</div>`:""}).join("")||`<p class="empty">Todavía no hay grupos. Crea el primero con «Nuevo grupo».</p>`;
}
function claseDetail(g){
  const st=data.filter(s=>s.curso===g.n);
  const reus=C.reuniones.filter(r=>r.t.includes(g.n)&&r.d>=TODAY).sort(byDT);
  return `<button class="btn" data-act="clase-back" style="margin-bottom:16px">← Todas las clases</button>
  <div class="pagehead"><div><p class="eyebrow">${g.etapa}</p><h2>${esc(g.n)}</h2><p>${g.al} alumnos · ${esc(g.aula)}</p></div>
    <span class="toolbar"><button class="btn" data-act="edit" data-k="grupo" data-id="${g.id}">Editar grupo</button>${ui.delArm==="grupo:"+g.id?`<button class="btn arm" data-act="del" data-k="grupo" data-id="${g.id}">¿Eliminar el grupo?</button>`:`<button class="btn" data-act="del" data-k="grupo" data-id="${g.id}" style="color:var(--crit)">Eliminar</button>`}</span></div>
  <div class="grid" style="margin-top:0">
    <section class="block"><h3>Datos del grupo</h3><dl>
      <div><dt>Tutor/a</dt><dd>${esc(g.tutor)}</dd></div>
      <div><dt>Atención a familias</dt><dd>${esc(g.tf)}</dd></div>
      <div><dt>Equipo docente</dt><dd>${esc(g.eq)}</dd></div></dl></section>
    <section class="block"><h3>Alumnos con ficha <span class="due" style="display:inline">${st.length} de ${g.al}</span></h3>
      ${st.length?st.map(s=>itemHTML(s,null,"")).join(""):`<p class="due">Ningún alumno de este grupo tiene ficha todavía.</p>`}</section>
    <section class="block"><h3>Próximas reuniones del grupo</h3>
      ${reus.length?`<ul class="rows">${reus.map(r=>`<li><a class="rowi" href="#reuniones" style="grid-template-columns:72px 1fr"><span class="when">${whenLabel(r.d)}<br>${r.h}</span><span class="rt">${esc(r.t)}</span></a></li>`).join("")}</ul>`:`<p class="due">No hay reuniones programadas.</p>`}</section>
  </div>`;
}

function renderReuniones(){
  const tipos=[...new Set(C.reuniones.map(r=>r.tipo))].sort();
  let L=C.reuniones.filter(r=>ui.reuTab==="prox"?r.d>=TODAY:r.d<TODAY).filter(r=>!ui.reuTipo||r.tipo===ui.reuTipo).sort(byDT);
  if(ui.reuTab==="pas")L.reverse();
  return `<div class="pagehead"><div><h2>Reuniones</h2><p>Órdenes del día, actas y acuerdos</p></div>
    <div class="toolbar"><span class="seg"><button data-act="reu-tab" data-v="prox" aria-pressed="${ui.reuTab==="prox"}">Próximas</button><button data-act="reu-tab" data-v="pas" aria-pressed="${ui.reuTab==="pas"}">Anteriores</button></span>
    <select id="reuTipo" class="btn" aria-label="Filtrar por tipo"><option value="">Todos los tipos</option>${tipos.map(t=>`<option ${t===ui.reuTipo?"selected":""}>${t}</option>`).join("")}</select>
    <button class="btn primary" data-act="new" data-k="reunion">+ Nueva reunión</button></div></div>
  ${L.length?L.map(r=>`<article class="reu"><div class="datebox ${r.d===TODAY?"today":""}"><b>${pd(r.d).getDate()}</b><span>${fMon(r.d)}</span></div>
    <div style="min-width:0"><div class="aus-h"><div class="flags" style="margin:0"><span class="tag ${tipoCls(r.tipo)}">${esc(r.tipo)}</span>${r.conf?'<span class="lock">Confidencial</span>':""}${r.d===TODAY?'<span class="pill p-ok">Hoy</span>':""}</div>${rowAct("reunion",r.id)}</div>
    <h4>${esc(r.t)}</h4><div class="meta">${cap(fLong(r.d))} · ${esc(r.h)} · ${esc(r.lugar||"Lugar por definir")} · Convoca: ${esc(r.conv)}</div>
    <details ${ui.actaEdit===r.id?"open":""}><summary>Orden del día y acta</summary><div class="det">
      <dt>Orden del día</dt>${r.orden.length?`<ol>${r.orden.map(o=>`<li>${esc(o)}</li>`).join("")}</ol>`:`<dd>Sin orden del día.</dd>`}
      <dt>Acta y acuerdos</dt>
      ${ui.actaEdit===r.id?`<textarea id="acta-${r.id}" aria-label="Acta">${esc(r.acta)}</textarea><div class="toolbar"><button class="btn sm" data-act="acta-cancel">Cancelar</button><button class="btn sm primary" data-act="acta-save" data-id="${r.id}">Guardar acta</button></div>`
      :`<dd>${r.acta?esc(r.acta):'<span class="due" style="display:inline">Sin acta todavía.</span>'}</dd><div><button class="btn sm" data-act="acta-edit" data-id="${r.id}">${r.acta?"Editar acta":"Añadir acta"}</button></div>`}
    </div></details></div></article>`).join(""):`<p class="empty">No hay reuniones ${ui.reuTab==="prox"?"próximas":"anteriores"}${ui.reuTipo?" de tipo "+esc(ui.reuTipo):""}.</p>`}`;
}

function renderCalendario(){
  const items=[...C.reuniones.map(r=>({d:r.d,h:r.h,t:r.t,tag:"Reunión",cls:tipoCls(r.tipo),k:"reunion",id:r.id})),...C.eventos.map(e=>({d:e.d,t:e.t,tag:e.tipo,cls:tipoCls(e.tipo),k:"evento",id:e.id}))].filter(x=>x.d>=TODAY).sort(byDT);
  const groups={};items.forEach(x=>(groups[x.d.slice(0,7)]??=[]).push(x));
  return `<div class="pagehead"><div><h2>Calendario</h2><p>Reuniones, salidas, evaluaciones y festivos</p></div>
    <span class="toolbar"><button class="btn" data-act="new" data-k="reunion">+ Nueva reunión</button><button class="btn primary" data-act="new" data-k="evento">+ Nuevo evento</button></span></div>`+
   (items.length?Object.entries(groups).map(([m,xs])=>`<h3 class="sec">${cap(fMonthY(m+"-01"))}</h3><div class="card"><ul class="rows">${xs.map(x=>`<li><div class="rowi" style="cursor:default;grid-template-columns:72px 1fr auto auto;align-items:center"><span class="when ${x.d===TODAY?"today":""}">${whenLabel(x.d)}${x.h?`<br>${x.h}`:""}</span><span class="rt">${esc(x.t)}</span><span class="tag ${x.cls}">${esc(x.tag)}</span>${rowAct(x.k,x.id)}</div></li>`).join("")}</ul></div>`).join(""):`<p class="empty">No hay eventos próximos. Añade uno con «Nuevo evento».</p>`);
}

function claustroRows(){
  const q=norm(ui.claustroQ);
  const L=C.docentes.filter(d=>!q||norm(`${d.n} ${d.cargo} ${d.esp} ${d.tut}`).includes(q));
  return L.length?L.map(d=>`<tr><td><b>${esc(d.n)}</b></td><td>${esc(d.cargo)}</td><td>${esc(d.esp)}</td><td>${esc(d.tut)}</td><td style="user-select:all">${esc(d.mail)}</td></tr>`).join(""):`<tr><td colspan="5" class="due">Nadie coincide con «${esc(ui.claustroQ)}».</td></tr>`;
}
function renderClaustro(){
  return `<div class="pagehead"><div><h2>Claustro</h2><p>${C.docentes.length} docentes · cargos, tutorías y contacto</p></div>
    <input id="claustroQ" class="filterin" type="search" placeholder="Filtrar por nombre, cargo o grupo…" value="${esc(ui.claustroQ)}" aria-label="Filtrar docentes"></div>
  <div class="tblwrap"><table><thead><tr><th>Nombre</th><th>Cargo</th><th>Especialidad</th><th>Tutoría</th><th>Correo</th></tr></thead><tbody id="ctb">${claustroRows()}</tbody></table></div>`;
}

function turnoNames(di,fi,pool){
  const k=di+"-"+fi; if(C.turnos[k])return C.turnos[k];
  const n=pool.length; return n?[pool[(di*7+fi*2)%n].n,pool[(di*7+fi*2+1)%n].n]:[];
}
function renderGuardias(){
  const {mon,todayIdx}=weekOf(); const di=ui.guardDay??todayIdx; const date=addDays(mon,di);
  const aus=C.ausencias.filter(a=>a.d===date); const absent=new Set(aus.map(a=>a.doc));
  const pool=C.docentes.filter(d=>!absent.has(d.n));
  const fIdx=h=>FRANJAS.findIndex(f=>f.startsWith(h));
  const opts=(c)=>{const fi=fIdx(c.h);const on=fi>=0?turnoNames(di,fi,pool).filter(n=>!absent.has(n)):[];
    const rest=pool.map(d=>d.n).filter(n=>!on.includes(n));
    return `<option value="Por asignar" ${c.c==="Por asignar"?"selected":""}>Por asignar</option>${on.length?`<optgroup label="De guardia en esta franja">${on.map(n=>`<option ${n===c.c?"selected":""}>${esc(n)}</option>`).join("")}</optgroup>`:""}<optgroup label="Resto del claustro">${rest.map(n=>`<option ${n===c.c?"selected":""}>${esc(n)}</option>`).join("")}</optgroup>`};
  const pend=aus.reduce((n,a)=>n+a.cob.filter(c=>c.c==="Por asignar").length,0);
  return `<div class="pagehead"><div><h2>Guardias y sustituciones</h2><p>${cap(fLong(date))}${pend?` · <span style="color:var(--crit);font-weight:700">${pend} por asignar</span>`:""}</p></div>
    <span class="toolbar"><span class="seg">${DIAS.map((d,i)=>`<button data-act="guard-day" data-v="${i}" aria-pressed="${i===di}">${d.slice(0,3)} ${pd(addDays(mon,i)).getDate()}</button>`).join("")}</span>
    <button class="btn primary" data-act="new" data-k="ausencia">+ Nueva ausencia</button></span></div>
  <div class="grid" style="margin-top:0">
   <section class="block"><h3>Ausencias y sustituciones</h3>
    ${aus.length?aus.map(a=>`<div class="aus"><div class="aus-h"><span><b>${esc(a.doc)}</b> <span class="due" style="display:inline">· ${esc(a.mot)}</span></span>${rowAct("ausencia",a.id)}</div>
      ${a.cob.length?`<table style="min-width:0;margin-top:6px"><tbody>${a.cob.map((c,i)=>`<tr><td class="mono">${c.h}</td><td>${esc(c.g)}</td><td><select class="cobsel ${c.c==="Por asignar"?"unassigned":""}" data-cob="${a.id}|${i}" aria-label="Quién cubre ${esc(c.g)} a las ${c.h}">${opts(c)}</select></td><td style="width:34px"><button class="ib del" data-act="cob-del" data-id="${a.id}|${i}" aria-label="Quitar franja" title="Quitar franja">${svg("trash")}</button></td></tr>`).join("")}</tbody></table>`:`<p class="due" style="margin:6px 0 0">Añade las franjas que hay que cubrir.</p>`}
      <div class="cobadd"><select id="cobF-${a.id}" aria-label="Franja">${FRANJAS.filter(f=>!f.includes("Patio")).map(f=>`<option>${f}</option>`).join("")}</select><select id="cobG-${a.id}" aria-label="Grupo">${C.grupos.map(g=>`<option>${esc(g.n)}</option>`).join("")}</select><button class="btn sm" data-act="cob-add" data-id="${a.id}">+ Añadir franja</button></div></div>`).join(""):`<p class="due">No hay ausencias registradas este día.</p>`}
   </section>
   <section class="block"><h3>Docentes de guardia</h3>
    <table style="min-width:0"><tbody>${FRANJAS.map((f,fi)=>{const names=turnoNames(di,fi,pool);return `<tr><td class="mono">${f}</td><td>${names.length?names.map(n=>absent.has(n)?`<s style="color:var(--muted)">${esc(n)}</s>`:esc(n)).join(" · "):'<span class="pill p-crit">Sin guardia</span>'}</td><td style="width:34px"><button class="ib" data-act="turno" data-v="${di}|${fi}" aria-label="Editar guardia de ${f}" title="Editar">${svg("edit")}</button></td></tr>`}).join("")}</tbody></table>
   </section>
  </div>`;
}

function protoStudents(p){
  const kws=(p.kw||"").split(",").map(x=>norm(x.trim())).filter(Boolean);
  if(!kws.length)return null;
  return data.filter(s=>{const h=norm((s.social["Protocolos activos"]||"")+" "+(s.social["Medicación"]||""));return kws.some(k=>h.includes(k))});
}
function renderProtocolos(){
  return `<div class="pagehead"><div><h2>Protocolos</h2><p>Qué hacer en cada caso y qué alumnos lo tienen activo</p></div><button class="btn primary" data-act="new" data-k="protocolo">+ Nuevo protocolo</button></div>
  ${C.protos.length?`<div class="pgrid">${C.protos.map(p=>{const st=protoStudents(p);return `<section class="block"><h3>${esc(p.t)}${rowAct("protocolo",p.id)}</h3>${p.desc?`<p>${esc(p.desc)}</p>`:""}
    <dl><div><dt>Responsable</dt><dd>${esc(p.resp||"—")}</dd></div><div><dt>Pasos</dt><dd style="white-space:normal">${p.pasos.length?`<ol>${p.pasos.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:"—"}</dd></div>
    ${st?`<div><dt>Alumnos con este protocolo</dt><dd>${st.length?`<span class="chips">${st.map(s=>`<button class="chip" data-act="stu" data-id="${s.id}">${esc(s.nombre)}</button>`).join("")}</span>`:'<span class="due" style="display:inline">Ninguno</span>'}</dd></div>`:""}</dl></section>`}).join("")}</div>`:`<p class="empty">No hay protocolos. Crea el primero con «Nuevo protocolo».</p>`}
  <p class="note">Pasos orientativos de ejemplo. Seguid siempre el protocolo oficial vigente del Departament d'Educació.</p>`;
}

function renderTareas(){
  const P=pendientes(), H=C.tareas.filter(t=>t.done);
  const L=ui.tareaTab==="pend"?P:H;
  return `<div class="pagehead"><div><h2>Tareas</h2><p>Lo que queda por hacer, quién lo hace y para cuándo</p></div>
    <span class="seg"><button data-act="tarea-tab" data-v="pend" aria-pressed="${ui.tareaTab==="pend"}">Pendientes (${P.length})</button><button data-act="tarea-tab" data-v="hechas" aria-pressed="${ui.tareaTab==="hechas"}">Hechas (${H.length})</button></span></div>
  <form class="inline-form" id="tareaForm"><input type="text" id="k-t" placeholder="Nueva tarea…" required aria-label="Nueva tarea"><input id="k-w" value="${esc(prof.nombre)}" aria-label="Responsable" style="flex:0 1 160px"><input type="date" id="k-d" value="${addDays(TODAY,7)}" aria-label="Fecha límite"><button class="btn primary">Añadir</button></form>
  <div class="card">${L.length?`<ul class="rows">${L.map(taskRow).join("")}</ul>`:`<p class="empty">${ui.tareaTab==="pend"?"No hay tareas pendientes.":"Todavía no hay tareas hechas."}</p>`}</div>`;
}

function renderComunicados(){
  const cls={Borrador:"p-warn",Programado:"p-info",Enviado:"p-ok"};
  return `<div class="pagehead"><div><h2>Comunicados</h2><p>Circulares y avisos a familias y comunidad educativa</p></div></div>
  <div class="tblwrap"><table><thead><tr><th>Comunicado</th><th>Para</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>
  ${C.comunicados.map(c=>`<tr><td><b>${esc(c.t)}</b></td><td>${esc(c.para)}</td><td style="white-space:nowrap">${c.d?whenLabel(c.d):'<span class="due" style="display:inline">Sin fecha</span>'}</td><td><span class="pill ${cls[c.est]}">${c.est}</span></td></tr>`).join("")}</tbody></table></div>`;
}

function renderDocumentos(){
  return `<div class="pagehead"><div><h2>Documentos del centro</h2><p>Los documentos de referencia, con su enlace a Drive en un solo sitio</p></div></div>
  <div class="card"><ul class="rows">${C.docs.map(d=>`<li class="doc"><div style="min-width:0;flex:1 1 260px"><b>${esc(d.t)}</b><p>${esc(d.desc)}</p><small>Actualizado: ${esc(d.upd)}</small></div>
    <div class="acts">${ui.docEdit===d.id?`<input id="doc-url" type="url" placeholder="https://drive.google.com/…" value="${esc(d.url)}" aria-label="Enlace"><button class="btn sm" data-act="doc-cancel">Cancelar</button><button class="btn sm primary" data-act="doc-save" data-id="${d.id}">Guardar</button>`
    :d.url?`<a class="btn sm primary" href="${esc(d.url)}" target="_blank" rel="noopener">Abrir</a><button class="btn sm ghost" data-act="doc-link" data-id="${d.id}">Cambiar enlace</button>`
    :`<button class="btn sm" data-act="doc-link" data-id="${d.id}">Añadir enlace</button>`}</div></li>`).join("")}</ul></div>`;
}
