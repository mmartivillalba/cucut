/* ---------- chat ---------- */
function unread(c){const r=C.chat.read[c]||0;return C.chat.msgs.filter(m=>m.c===c&&m.ts>r&&m.w!==prof.nombre).length}
const totalUnread=()=>C.chat.canales.reduce((a,c)=>a+unread(c.id),0);
const activeAlerts=()=>C.chat.msgs.filter(m=>m.alert&&m.alert.estado!=="resuelta").sort((a,b)=>b.ts-a.ts);
const hhmm=ts=>new Date(ts).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"});
function alertCard(m){
  const a=m.alert, st=data.find(s=>s.id===a.alumno), done=a.estado==="resuelta", mine=m.w===prof.nombre;
  const head=done?"Resuelta":a.estado==="atendida"?"En camino":"Pide ayuda";
  return `<div class="alertcard ${done?"done":""}"><h5>${head} · ${esc(ALERT_T[a.tipo])}</h5>
   <div class="meta">${esc(a.lugar)}${st?` · Alumno: <button class="link" data-act="stu" data-id="${st.id}">${esc(st.nombre)}</button> (${esc(st.curso)})`:""}</div>
   ${a.det?`<p>${esc(a.det)}</p>`:""}
   ${st&&!done?st.alertas.map(x=>`<div class="watch">Atención: ${esc(x.t)}</div>`).join(""):""}
   <div class="toolbar" style="margin-top:8px">
    ${a.estado==="activa"&&!mine?`<button class="btn sm primary" data-act="alert-go" data-id="${m.id}">Voy yo</button>`:""}
    ${a.estado==="activa"&&mine?`<span class="due" style="display:inline">Esperando respuesta…</span>`:""}
    ${a.por?`<span class="due" style="display:inline">${done?"Atendida por":"Va"}: <b>${esc(a.por)}</b></span>`:""}
    ${!done?`<button class="btn sm" data-act="alert-done" data-id="${m.id}">Marcar como resuelta</button>`:""}
   </div></div>`;
}
function renderChatPanel(){
  const P=$("#chatPanel"),F=$("#fab");
  P.hidden=!ui.chatOpen; P.classList.toggle("max",!!ui.chatMax);
  $("#shell").classList.toggle("chatopen",!!ui.chatOpen);
  const u=totalUnread();
  F.innerHTML=(ui.chatOpen?svg("down"):svg("chat"))+(u&&!ui.chatOpen?`<span class="badge">${u}</span>`:"");
  F.setAttribute("aria-label",ui.chatOpen?"Cerrar chat":`Abrir chat${u?` (${u} sin leer)`:""}`);F.setAttribute("aria-expanded",!!ui.chatOpen);
  if(!ui.chatOpen)return;
  const ch=C.chat.canales.find(c=>c.id===ui.chan)||C.chat.canales[0];
  const L=C.chat.msgs.filter(m=>m.c===ch.id).sort((a,b)=>a.ts-b.ts);
  C.chat.read[ch.id]=Date.now();saveC();
  let last="";
  const msgs=L.map(m=>{const dk=iso(new Date(m.ts));const sep=dk!==last?`<div class="daysep">${whenLabel(dk)}</div>`:"";last=dk;
    return sep+`<div class="msg ${m.w===prof.nombre?"mine":""}"><span class="av">${initials(m.w)}</span><div style="min-width:0"><div class="mh"><b>${esc(m.w)}</b> · ${hhmm(m.ts)}</div>${m.t?`<p>${esc(m.t)}</p>`:""}${m.alert?alertCard(m):""}</div></div>`}).join("");
  const keep=document.activeElement&&document.activeElement.id==="msgIn"?$("#msgIn").value:null;
  P.innerHTML=`<div class="cp-head"><b>Chat del centro</b>
    <button class="iconbtn cp-max" data-act="chat-max" aria-label="${ui.chatMax?"Reducir chat":"Ampliar chat"}" title="${ui.chatMax?"Reducir":"Ampliar"}">${svg(ui.chatMax?"shrink":"grow")}</button>
    <button class="iconbtn" data-act="chat-close" aria-label="Cerrar chat" title="Cerrar">${svg("close")}</button></div>
  <div class="chat"><nav class="chans" aria-label="Canales"><h4>Canales</h4>${C.chat.canales.map(c=>{const n=unread(c.id);return `<button class="chan ${c.urg?"urg":""}" data-act="chan" data-id="${c.id}" aria-current="${c.id===ch.id}"><span># ${esc(c.n)}</span>${n?`<span class="badge">${n}</span>`:""}</button>`}).join("")}</nav>
  <section class="conv"><div class="conv-head"><div style="min-width:0"><b># ${esc(ch.n)}</b> <span class="due" style="display:inline">· ${esc(ch.d)}</span></div>
    ${ch.urg?`<span class="toolbar"><button class="btn sm" data-act="sim-alert">Simular alerta</button><button class="btn sm help-btn" data-act="help">Pedir ayuda</button></span>`:ch.conf?'<span class="pill p-crit">Confidencial</span>':""}</div>
  <div class="msgs" id="msgs">${msgs||'<p class="empty">Todavía no hay mensajes en este canal.</p>'}</div>
  <form class="composer" id="msgForm"><textarea id="msgIn" placeholder="Escribe en #${esc(ch.n)}…" aria-label="Mensaje"></textarea><button class="btn primary">Enviar</button></form></section></div>`;
  const mm=$("#msgs");mm.scrollTop=mm.scrollHeight;
  if(keep!==null){$("#msgIn").value=keep;$("#msgIn").focus()}
}
function openChat(ch){if(ch)ui.chan=ch;ui.chatOpen=true;closeNotif();renderChatPanel();updateBadges();const i=$("#msgIn");if(i&&window.innerWidth>760)i.focus()}
function closeChat(){ui.chatOpen=false;renderChatPanel()}
function postMsg(c,w,t,alert){const m={id:"m"+Date.now()+Math.random().toString(36).slice(2,6),c,w,ts:Date.now(),t,alert};C.chat.msgs.push(m);saveC();return m}
function refresh(){renderChatPanel();updateBadges();if(ui.notifOpen)renderNotif();if(cur==="inicio"&&!($("#hq")&&$("#hq").value))rp()}
function addNotif(n){C.notifs.push({id:"n"+Date.now(),ts:Date.now(),read:false,...n});saveC()}
let actx;
function beep(){if(!prof.prefs.sonido)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t0=actx.currentTime;[0,.3,.6,1.2,1.5,1.8].forEach(o=>{const os=actx.createOscillator(),g=actx.createGain();os.type="square";os.frequency.value=o<1?880:1046;g.gain.setValueAtTime(.0001,t0+o);g.gain.exponentialRampToValueAtTime(.12,t0+o+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+o+.22);os.connect(g).connect(actx.destination);os.start(t0+o);os.stop(t0+o+.25)})}catch(e){}}
let flashT=null;
function flash(on){clearInterval(flashT);document.title="Cucut";if(on){let k=0;flashT=setInterval(()=>{document.title=++k%2?"¡Ayuda urgente! · Cucut":"Cucut"},800)}}
function showAlarm(m){
  const a=m.alert, st=data.find(s=>s.id===a.alumno);
  $("#alarm").innerHTML=`<span class="dot"></span><div style="flex:1;min-width:200px"><b>${esc(m.w)} pide ayuda · ${esc(ALERT_T[a.tipo])}</b><div>${esc(a.lugar)}${st?` · ${esc(st.nombre)} (${esc(st.curso)})`:""}${a.det?` · ${esc(a.det)}`:""}</div>${st?st.alertas.map(x=>`<div><b style="display:inline;font-size:14px">Atención:</b> ${esc(x.t)}</div>`).join(""):""}</div>
   <button class="btn sm go" data-act="alert-go" data-id="${m.id}">Voy yo</button><button class="btn sm" data-act="alarm-see" data-id="${m.id}">Ver en el chat</button><button class="btn sm" data-act="alarm-close">Silenciar</button>`;
  $("#alarm").hidden=false;beep();flash(true);
}
function hideAlarm(){$("#alarm").hidden=true;flash(false)}
function openHelp(){
  $("#helpOpts").innerHTML=Object.entries(ALERT_T).map(([k,t],i)=>`<label class="opt"><input type="radio" name="htipo" value="${k}" ${i===0?"checked":""}> ${esc(t)}</label>`).join("");
  $("#lugares").innerHTML=[...C.grupos.map(g=>g.aula+" ("+g.n+")"),"Patio","Gimnasio","Comedor","Pasillo","Puerta principal","Baños"].map(l=>`<option value="${esc(l)}">`).join("");
  $("#h-a").innerHTML=`<option value="">— Ninguno —</option>`+[...data].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(s=>`<option value="${s.id}">${esc(s.nombre)} · ${esc(s.curso)}</option>`).join("");
  $("#h-d").value="";$("#helpModal").hidden=false;$("#helpOpts input").focus();
}
const closeHelp=()=>{$("#helpModal").hidden=true};
function simulateResponders(m){
  const who=["Àlex Mir","Ramon Fité","Toni Sala"].find(n=>n!==prof.nombre);
  setTimeout(()=>{if(m.alert.estado!=="activa")return;m.alert.estado="atendida";m.alert.por=who;postMsg("ayuda",who,"Voy yo. Estoy al lado.");refresh();toast(who+" va a ayudarte")},3500);
  if(m.alert.tipo==="fuga")setTimeout(()=>{postMsg("ayuda","Neus Bosch","Desde dirección aviso a la familia y miro la puerta de entrada.");refresh()},6500);
}
function act(b){
  const id=b.dataset.id;
  switch(b.dataset.act){
    case"stu":hideAlarm();closeNotif();if(window.innerWidth<=760)closeChat();goStudent(id);break;
    case"chan":ui.chan=id;renderChatPanel();updateBadges();if(window.innerWidth>760)$("#msgIn").focus();break;
    case"chat-open":openChat();break;
    case"stu-new":openEditor({title:"Nuevo alumno",fields:SF(),value:{curso:C.grupos[0]?C.grupos[0].n:"",tags:[]},saveLabel:"Crear ficha",onSave:o=>{const id="n"+Date.now();data.unshift({id,nombre:o.nombre,curso:o.curso,tags:o.tags,alertas:[],hist:[],basicos:{"Fecha de nacimiento":o.fnac,"Tutor/a":(C.grupos.find(g=>g.n===o.curso)||{}).tutor||""},nee:{},social:{}});save();setTimeout(()=>goStudent(id));return"Ficha creada"}});break;
    case"stu-edit":{const st=data.find(x=>x.id===id);openEditor({title:"Editar alumno",fields:SF(),value:{nombre:st.nombre,curso:st.curso,fnac:st.basicos["Fecha de nacimiento"]||"",tags:st.tags},onSave:o=>{st.nombre=o.nombre;st.curso=o.curso;st.basicos["Fecha de nacimiento"]=o.fnac;st.tags=o.tags;save();return"Ficha guardada"},onDelete:()=>{delRec("alumno",id)}});break}
    case"stu-ask":{const st=data.find(x=>x.id===id);askOrSearch(`Resúmeme la situación de ${st.nombre} y qué tengo que tener en cuenta`);break}
    case"al-clear":ui.al={...ui.al,q:"",clase:"",etapa:"",edad:"",tag:"",alert:false};rp();break;
    case"blk-edit":editing=b.dataset.k;rp();break;
    case"blk-cancel":editing=null;rp();break;
    case"blk-save":{const st=data.find(x=>x.id===ui.stu),k=b.dataset.k;document.querySelectorAll(`[id^="ed-${k}-"]`).forEach(el=>st[k][el.dataset.f]=el.value.trim());editing=null;save();rp();toast("Ficha guardada");break}
    case"note-new":adding=true;if(ui.stuTab!=="historial")location.hash="alumno-"+ui.stu+"-historial";else{rp();$("#n-t").focus()}break;
    case"note-cancel":adding=false;rp();break;
    case"alert-add":{const st=data.find(x=>x.id===ui.stu);openEditor({title:"Nueva alerta",help:"Las alertas se ven en la ficha, en Inicio y cuando alguien pide ayuda con este alumno.",fields:[{k:"n",l:"Nivel",type:"select",options:[["crit","Importante"],["warn","A tener en cuenta"]]},{k:"t",l:"Texto de la alerta",req:1,full:1,ph:"Ej.: alergia a la proteína de la leche"}],value:{n:"warn"},saveLabel:"Añadir",onSave:o=>{st.alertas.push({n:o.n,t:o.t});save();return"Alerta añadida"}});break}
    case"alert-del":{const st=data.find(x=>x.id===ui.stu);st.alertas.splice(+b.dataset.i,1);save();rp();toast("Alerta quitada");break}
    case"qa-more":ui.qaMore=true;rp();break;
    case"day-tab":ui.dayTab=b.dataset.v;rp();break;
    case"new":newRec(b.dataset.k);break;
    case"edit":editRec(b.dataset.k,id);break;
    case"del":{const key=b.dataset.k+":"+id;if(ui.delArm!==key){ui.delArm=key;refreshView();clearTimeout(ui.delT);ui.delT=setTimeout(()=>{if(ui.delArm===key){ui.delArm=null;refreshView()}},4000);break}
      ui.delArm=null;delRec(b.dataset.k,id);saveC();refreshView();toast("Eliminado");break}
    case"turno":{const [di,fi]=b.dataset.v.split("|").map(Number);const {mon}=weekOf();const absent=new Set(C.ausencias.filter(a=>a.d===addDays(mon,di)).map(a=>a.doc));editTurno(di,fi,turnoNames(di,fi,C.docentes.filter(d=>!absent.has(d.n))));break}
    case"cob-add":{const a=C.ausencias.find(x=>x.id===id);a.cob.push({h:$("#cobF-"+id).value,g:$("#cobG-"+id).value,c:"Por asignar"});a.cob.sort((x,y)=>FRANJAS.indexOf(x.h)-FRANJAS.indexOf(y.h));saveC();rp();toast("Franja añadida");break}
    case"cob-del":{const [aid,i]=id.split("|");const a=C.ausencias.find(x=>x.id===aid);a.cob.splice(+i,1);saveC();rp();break}
    case"hq-go":askOrSearch($("#hq").value.trim());break;
    case"ai-ex":askOrSearch(b.textContent.trim());break;
    case"ai-stop":ui.aiCtl&&ui.aiCtl.abort();break;
    case"ai-new":if(ui.aiBusy)break;ui.curS=null;rp();if(window.innerWidth>760){const i=$("#hq");if(i)i.focus()}break;
    case"ai-go":goNav(b.dataset.v);break;
    case"chat-close":closeChat();break;
    case"chat-max":ui.chatMax=!ui.chatMax;renderChatPanel();break;
    case"ntab":ui.notifTab=b.dataset.v;renderNotif();break;
    case"nread-all":C.notifs.forEach(n=>n.read=true);saveC();renderNotif();updateBadges();break;
    case"nopen":{const n=C.notifs.find(x=>x.id===id);if(!n)break;n.read=true;saveC();closeNotif();updateBadges();
      if(n.href.startsWith("#"))location.hash=n.href.slice(1);else if(n.href.startsWith("stu:"))goStudent(n.href.slice(4));else if(n.href.startsWith("chat:"))openChat(n.href.slice(5));else if(n.href==="ncom")location.hash="comunicados";break}
    case"ncom":closeNotif();location.hash="comunicados";break;
    case"help":openHelp();break;
    case"alert-go":{const m=C.chat.msgs.find(x=>x.id===id);if(m&&m.alert.estado==="activa"){m.alert.estado="atendida";m.alert.por=prof.nombre;postMsg(m.c,prof.nombre,"Voy yo.");toast("Has avisado de que vas")}hideAlarm();refresh();break}
    case"alert-done":{const m=C.chat.msgs.find(x=>x.id===id);if(m){m.alert.estado="resuelta";m.alert.por=m.alert.por||prof.nombre;saveC()}hideAlarm();refresh();toast("Alerta resuelta");break}
    case"alarm-see":hideAlarm();openChat("ayuda");break;
    case"alarm-close":hideAlarm();break;
    case"sim-alert":{const m=postMsg("ayuda","Laura Pujol","",{tipo:"fuga",lugar:"Aula 7 · 1ª planta (1º Primaria B)",alumno:"a5",det:"Aina no ha vuelto del baño y no la encontramos. Necesito a alguien en pasillos y en la puerta.",estado:"activa",por:null});addNotif({kind:"alerta",t:"Laura Pujol pide ayuda: un alumno se ha ido del aula",sub:"Aula 7 · Aina Rodríguez López",href:"chat:ayuda"});refresh();showAlarm(m);break}
    default:return false;
  }
  return true;
}

function renderPerfil(){
  const p=prof, ed=ui.perfEdit;
  const misT=C.tareas.filter(t=>t.w===p.nombre&&!t.done).length;
  const notas=data.reduce((n,s)=>n+s.hist.filter(h=>h.w===p.nombre).length,0);
  const atend=C.chat.msgs.filter(m=>m.alert&&m.alert.por===p.nombre).length;
  const reus=C.reuniones.filter(r=>r.d>=TODAY&&(r.conv===p.nombre||p.comisiones.includes(r.tipo))).length;
  const F=[["nombre","Nombre"],["cargo","Cargo o función"],["email","Correo del centro"],["ext","Teléfono interno"],["lugar","Dónde encontrarme"],["atencion","Horario de atención"]];
  const pref=(k,t,d)=>`<label class="pref" for="pf-${k}"><span><b>${t}</b><small>${d}</small></span><input class="sw" type="checkbox" id="pf-${k}" data-pref="${k}" ${p.prefs[k]?"checked":""}></label>`;
  const dark=document.documentElement.getAttribute("data-theme")==="dark", col=$("#shell").classList.contains("collapsed");
  return `<div class="phead"><span class="av">${initials(p.nombre)}</span><div><p class="eyebrow">Mi perfil</p><h2>${esc(p.nombre)}</h2><p>${esc(p.cargo)} · ${esc(p.email)}</p></div></div>
  <div class="grid" style="margin-top:0">
   <section class="block"><h3>Datos personales${ed?"":`<button class="btn" data-act="perf-edit">Editar</button>`}</h3>
    ${ed?`<form class="form" id="perfForm" style="border:0;padding:0;margin:0">${F.map(([k,l])=>`<label>${l}<input id="pp-${k}" value="${esc(p[k])}" ${k==="nombre"?(SES?"readonly required":"required"):""}></label>`).join("")}
      <div class="acts"><button type="button" class="btn" data-act="perf-cancel">Cancelar</button><button class="btn primary">Guardar</button></div></form>`
    :`<dl>${F.map(([k,l])=>`<div><dt>${l}</dt><dd>${esc(p[k]||"—")}</dd></div>`).join("")}</dl>`}
   </section>
   <section class="block"><h3>Mi actividad</h3>
    <div class="stats"><div class="stat"><b>${misT}</b><span>tareas pendientes</span></div><div class="stat"><b>${reus}</b><span>próximas reuniones</span></div><div class="stat"><b>${notas}</b><span>notas escritas</span></div><div class="stat"><b>${atend}</b><span>ayudas atendidas</span></div></div>
    <p class="due" style="margin-top:12px"><a class="link" href="#tareas">Ver mis tareas</a></p>
   </section>
   <section class="block"><h3>Mis grupos</h3><p class="due" style="margin:0 0 10px">Los grupos con los que trabajas. Se marcan para ti en Clases.</p>
    <div class="chips">${C.grupos.map(g=>`<label class="chk"><input type="checkbox" data-grp="${g.id}" ${p.grupos.includes(g.id)?"checked":""}> ${esc(g.n)}</label>`).join("")}</div>
    <h3 style="margin-top:18px">Mis comisiones</h3>
    <div class="chips">${COMISIONES.map(c=>`<label class="chk"><input type="checkbox" data-com="${esc(c)}" ${p.comisiones.includes(c)?"checked":""}> ${esc(c)}</label>`).join("")}</div>
   </section>
   <section class="block"><h3>Notificaciones y alarmas</h3>
    ${pref("sonido","Sonido de la alarma de ayuda urgente","Suena cuando un compañero pide ayuda")}
    ${pref("chat","Avisos de mensajes del chat","Contador en el botón del chat")}
    ${pref("tareas","Avisos de tareas vencidas","En la campana de notificaciones")}
    ${pref("resumen","Resumen diario por correo","Disponible en la versión para el equipo")}
   </section>
   <section class="block"><h3>Apariencia</h3>
    <div class="pref" style="cursor:default"><span><b>Tema</b><small>Cómo se ve Cucut en este dispositivo</small></span><span class="seg"><button data-act="theme-set" data-v="light" aria-pressed="${!dark}">Claro</button><button data-act="theme-set" data-v="dark" aria-pressed="${dark}">Oscuro</button></span></div>
    <label class="pref" for="pf-col"><span><b>Menú lateral contraído</b><small>Muestra solo los iconos</small></span><input class="sw" type="checkbox" id="pf-col" data-collapse ${col?"checked":""}></label>
   </section>
   <section class="block"><h3>Datos de la demo</h3>
    <p class="due" style="margin:0 0 12px">Todo lo que cambias se guarda solo en este navegador. Puedes volver a los datos de ejemplo cuando quieras.</p>
    <button class="btn" data-act="reset-demo">${ui.resetArm?"¿Seguro? Pulsa otra vez para restaurar":"Restaurar datos de ejemplo"}</button>
   </section>
  </div>`;
}
function renderCentro(){
  const K=C.centro, ed=ui.centroEdit;
  const tot=C.grupos.reduce((a,g)=>a+g.al,0);
  const dir=C.docentes.filter(d=>/Director|Jefe|Jefa|Secretar/i.test(d.cargo));
  const blk=(k,t)=>`<section class="block"><h3>${t}${ed===k?"":`<button class="btn" data-act="centro-edit" data-v="${k}">Editar</button>`}</h3>
    ${ed===k?`<form class="form" id="centroForm" data-k="${k}" style="border:0;padding:0;margin:0">${Object.entries(K[k]).map(([f,v],i)=>`<label>${esc(f)}<input id="ce-${i}" data-f="${esc(f)}" value="${esc(v)}"></label>`).join("")}
      <div class="acts"><button type="button" class="btn" data-act="centro-cancel">Cancelar</button><button class="btn primary">Guardar</button></div></form>`
    :`<dl>${Object.entries(K[k]).map(([f,v])=>`<div><dt>${esc(f)}</dt><dd>${/^https:\/\//.test(v)?`<a href="${esc(v)}" target="_blank" rel="noopener" style="color:var(--accent)">${esc(v)}</a>`:esc(v)}</dd></div>`).join("")}</dl>`}</section>`;
  return `<div class="phead"><span class="av" style="border-radius:16px">${svg("centro")}</span><div><p class="eyebrow">Información del centro</p><h2>${esc(K.datos["Nombre"])}</h2><p>${esc(K.datos["Dirección"])} · Curso ${esc(K.datos["Curso escolar"])}</p></div></div>
  <div class="stats" style="margin-bottom:14px"><div class="stat"><b>${tot}</b><span>alumnos</span></div><div class="stat"><b>${C.grupos.length}</b><span>grupos</span></div><div class="stat"><b>${C.docentes.length}</b><span>docentes</span></div><div class="stat"><b>${[...new Set(C.grupos.map(g=>g.etapa))].length}</b><span>etapas: ${[...new Set(C.grupos.map(g=>g.etapa))].join(", ")}</span></div></div>
  <div class="hgrid" style="margin-top:0">
   ${blk("datos","Datos generales")}
   ${blk("horarios","Horarios y servicios")}
   <section class="block"><h3>Equipo directivo</h3><dl>${dir.map(d=>`<div><dt>${esc(d.cargo)}</dt><dd>${esc(d.n)} · <span style="user-select:all">${esc(d.mail)}</span></dd></div>`).join("")}</dl>
    <p class="due" style="margin-top:12px"><a class="link" href="#claustro">Ver todo el claustro</a></p></section>
  </div>
  <div class="pagehead" style="margin:26px 0 10px"><h3 class="sec" style="margin:0">Contactos externos</h3><button class="btn primary" data-act="new" data-k="contacto">+ Añadir contacto</button></div>
  <div class="tblwrap"><table class="ctable" style="min-width:520px"><thead><tr><th>Servicio</th><th>Para qué</th><th>Contacto</th><th style="width:80px"><span class="due" style="display:inline">Acciones</span></th></tr></thead><tbody>
   ${K.contactos.length?K.contactos.map(c=>`<tr><td>${esc(c.n)}</td><td>${esc(c.d)}</td><td class="tel">${esc(c.t)}</td><td>${rowAct("contacto",c.id)}</td></tr>`).join(""):`<tr><td colspan="4" class="due">No hay contactos. Añade el primero.</td></tr>`}</tbody></table></div>`;
}

const VIEWS={alumnos:renderAlumnos,alumno:renderFicha,perfil:renderPerfil,centro:renderCentro,inicio:renderInicio,clases:renderClases,reuniones:renderReuniones,calendario:renderCalendario,claustro:renderClaustro,guardias:renderGuardias,protocolos:renderProtocolos,tareas:renderTareas,comunicados:renderComunicados,documentos:renderDocumentos};
function navBadge(k){
  if(k==="tareas"){const n=C.tareas.filter(t=>!t.done&&t.d<=TODAY).length;return n}
  if(k==="guardias"){return C.ausencias.filter(a=>a.d===TODAY).reduce((n,a)=>n+a.cob.filter(c=>c.c==="Por asignar").length,0)}
  return 0;
}
const navHTML=()=>NAVG.map(g=>`<div class="grp">${`<div class="grp-t">${g.g||"General"}</div>`}${g.items.map(([k,l])=>{const u=navBadge(k);return `<a class="nv" href="#${k}" title="${l}" ${k===cur||(k==="alumnos"&&cur==="alumno")?'aria-current="page"':""}>${svg(k)}<span class="lbl">${l}</span>${u?`<span class="badge">${u}</span>`:""}</a>`}).join("")}</div>`).join("");
function updateBadges(){
  $("#nav").innerHTML=navHTML();
  const n=C.notifs.filter(x=>!x.read).length,bb=$("#bellBadge");bb.hidden=!n;bb.textContent=n;
  if(!ui.chatOpen){const u=prof.prefs.chat?totalUnread():0;$("#fab").innerHTML=svg("chat")+(u?`<span class="badge">${u}</span>`:"")}
}
const ago=ts=>{const m=Math.round((Date.now()-ts)/60000);if(m<1)return"ahora";if(m<60)return`hace ${m} min`;const h=Math.round(m/60);if(h<24)return`hace ${h} h`;const d=iso(new Date(ts));return whenLabel(d)==="Hoy"?"hoy":d===addDays(TODAY,-1)?"ayer":cap(fShort(d))};
const NKIND={alerta:"alerta",reunion:"reuniones",guardia:"guardias",tarea:"tareas",ficha:"alumnos",chat:"chat",comunicado:"comunicados"};
function renderNotif(){
  const el=$("#notif");$("#bellBtn").setAttribute("aria-expanded",!!ui.notifOpen);
  if(!ui.notifOpen){el.hidden=true;return}
  const N=[...C.notifs].sort((a,b)=>b.ts-a.ts), un=N.filter(n=>!n.read).length, t=ui.notifTab||"n";
  const cls={Borrador:"p-warn",Programado:"p-info",Enviado:"p-ok"};
  el.innerHTML=`<div class="np-head"><span class="seg"><button data-act="ntab" data-v="n" aria-pressed="${t==="n"}">Notificaciones${un?`<span class="badge">${un}</span>`:""}</button><button data-act="ntab" data-v="c" aria-pressed="${t==="c"}">Comunicados</button></span></div>
  <div class="np-body">${t==="n"?(N.length?N.map(n=>`<button class="nitem ${n.read?"":"unread"}" data-act="nopen" data-id="${n.id}">${ic(NKIND[n.kind]||"inicio","sm"+(n.kind==="alerta"?" crit":""))}<span class="rt"><span>${esc(n.t)}</span><small>${esc(n.sub||"")}${n.sub?" · ":""}${ago(n.ts)}</small></span>${n.read?"<span></span>":'<span class="udot" aria-label="Sin leer"></span>'}</button>`).join(""):`<p class="empty">No tienes notificaciones.</p>`)
   :C.comunicados.map(c=>`<div class="citem"><b>${esc(c.t)}</b><span class="due">${esc(c.para)} · ${c.d?whenLabel(c.d):"Sin fecha"}</span><span><span class="pill ${cls[c.est]}">${c.est}</span></span></div>`).join("")}</div>
  <div class="np-foot">${t==="n"?(un?`<button class="link" data-act="nread-all">Marcar todo como leído</button>`:`<span class="due">Todo leído</span>`):`<a href="#comunicados" data-act="ncom">Ver todos los comunicados</a>`}</div>`;
  el.hidden=false;
}
function closeNotif(){if(ui.notifOpen){ui.notifOpen=false;renderNotif()}}
function rp(){
  $("#page").innerHTML=VIEWS[cur]()+(cur==="protocolos"?"":`<p class="note">Datos de ejemplo. Los cambios se guardan solo en este navegador. El chat y las alarmas son simulados: en la versión para el equipo llegarían a todos los dispositivos, también como notificación en el móvil.</p>`);
  updateBadges();
}
function route(){
  const h=location.hash.slice(1);
  if(h==="chat"){openChat();location.replace("#inicio");return}
  const am=h.match(/^alumno-([a-z0-9]+?)(?:-(resumen|datos|nee|social|historial))?$/i);
  if(am){if(ui.stu!==am[1]){editing=null;adding=false;areaF=null}else if(ui.stuTab!==(am[2]||"resumen"))editing=null;ui.stu=am[1];ui.stuTab=am[2]||"resumen";cur="alumno";
    const st=data.find(x=>x.id===ui.stu);$("#crumb").innerHTML=`<span class="grp-c">Alumnado / </span><a href="#alumnos" class="crumb-a">Alumnos</a> / <b>${esc(st?st.nombre:"Ficha")}</b>`;}
  else{cur=NAV.some(n=>n[0]===h)?h:"inicio";
  const n=NAV.find(x=>x[0]===cur);
  $("#crumb").innerHTML=(n[2]?`<span class="grp-c">${n[2]} / </span>`:"")+`<b>${n[1]}</b>`;}
  $("#meBtn").textContent=initials(prof.nombre||"?").slice(0,1)||"?";
  setNav(false);closeNotif();closeMe();ui.perfEdit=false;ui.centroEdit=null;
  rp();$("#pageView").scrollTop=0;
}
window.addEventListener("hashchange",route);

/* ---------- eventos: páginas ---------- */
$("#page").addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b)return;const id=b.dataset.id;
  if(act(b))return;
  switch(b.dataset.act){
    case"clase":ui.clase=id;rp();$("#pageView").scrollTop=0;break;
    case"clase-back":ui.clase=null;rp();break;
    case"reu-tab":ui.reuTab=b.dataset.v;rp();break;
    case"acta-edit":ui.actaEdit=id;rp();break;
    case"acta-cancel":ui.actaEdit=null;rp();break;
    case"acta-save":{const r=C.reuniones.find(x=>x.id===id);r.acta=$("#acta-"+id).value.trim();ui.actaEdit=null;saveC();rp();toast("Acta guardada");break}
    case"guard-day":ui.guardDay=+b.dataset.v;rp();break;
    case"tarea-tab":ui.tareaTab=b.dataset.v;rp();break;
    case"doc-link":ui.docEdit=id;rp();{const i=$("#doc-url");if(i)i.focus()}break;
    case"doc-cancel":ui.docEdit=null;rp();break;
    case"doc-save":{const v=$("#doc-url").value.trim();if(v&&!/^https:\/\//i.test(v)){toast("El enlace tiene que empezar por https://");break}C.docs.find(x=>x.id===id).url=v;ui.docEdit=null;saveC();rp();toast(v?"Enlace guardado":"Enlace quitado");break}
    case"perf-edit":ui.perfEdit=true;rp();$("#pp-nombre").focus();break;
    case"perf-cancel":ui.perfEdit=false;rp();break;
    case"centro-edit":ui.centroEdit=b.dataset.v;rp();break;
    case"centro-cancel":ui.centroEdit=null;rp();break;
    case"theme-set":setTheme(b.dataset.v,true);rp();break;
    case"reset-demo":if(!ui.resetArm){ui.resetArm=true;rp();setTimeout(()=>{if(ui.resetArm){ui.resetArm=false;if(cur==="perfil")rp()}},4000);break}
      ui.resetArm=false;data=structuredClone(SAMPLE);C=sampleCentro();sel=null;save();saveC();rp();toast("Datos de ejemplo restaurados");break;
  }
});
$("#page").addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset.tarea){const k=C.tareas.find(x=>x.id===t.dataset.tarea);k.done=t.checked;saveC();const row=$("#row-"+k.id);if(row){row.classList.toggle("done",t.checked);row.classList.add("leaving")}toast(t.checked?"Tarea hecha":"Tarea reabierta");clearTimeout(ui.tkT);ui.tkT=setTimeout(()=>{if(cur!=="alumnos")rp()},1400)}
  if(t.id==="reuTipo"){ui.reuTipo=t.value;rp()}
  const AF={alClase:"clase",alEtapa:"etapa",alEdad:"edad",alTag:"tag",alSort:"sort"};
  if(AF[t.id]){ui.al[AF[t.id]]=t.value;rp()}
  if(t.id==="alAlert"){ui.al.alert=t.checked;rp()}
  if(t.id==="areaF"){areaF=t.value||null;rp()}
  if(t.dataset.cob){const [aid,i]=t.dataset.cob.split("|");const a=C.ausencias.find(x=>x.id===aid);a.cob[+i].c=t.value;saveC();rp();toast(t.value==="Por asignar"?"Franja sin asignar":`Asignada a ${t.value}`)}
  if(t.dataset.pref){prof.prefs[t.dataset.pref]=t.checked;saveP();updateBadges();toast("Preferencia guardada")}
  if(t.dataset.grp){prof.grupos=t.checked?[...prof.grupos,t.dataset.grp]:prof.grupos.filter(x=>x!==t.dataset.grp);saveP()}
  if(t.dataset.com){prof.comisiones=t.checked?[...prof.comisiones,t.dataset.com]:prof.comisiones.filter(x=>x!==t.dataset.com);saveP()}
  if(t.hasAttribute("data-collapse"))setCollapsed(t.checked);
});
function suggest(){
  const q=$("#hq").value.trim(), box=$("#sugg");
  if(!q){box.hidden=true;return}
  const res=results(q,null).slice(0,6);
  box.innerHTML=res.length?res.map(({s,m})=>itemHTML(s,m,q)).join(""):`<p class="due" style="padding:10px">Sin resultados para «${esc(q)}»</p>`;
  box.hidden=false;
}
$("#page").addEventListener("input",e=>{
  if(e.target.id==="hq")suggest();
  if(e.target.id==="alq"){ui.al.q=e.target.value;const R=alRows();$("#altb").innerHTML=R.html;$("#alcount").textContent=`${R.n} ${R.n===1?"alumno":"alumnos"}`}
  if(e.target.id==="claustroQ"){ui.claustroQ=e.target.value;$("#ctb").innerHTML=claustroRows()}
});
$("#page").addEventListener("keydown",e=>{
  if(e.target.id==="hq"&&e.key==="Enter"){e.preventDefault();askOrSearch(e.target.value.trim())}
  if(e.target.id==="hq"&&e.key==="Escape"){$("#sugg").hidden=true}
});
$("#page").addEventListener("submit",e=>{
  e.preventDefault();const f=e.target;
  if(f.id==="noteForm"){const st=data.find(x=>x.id===ui.stu);st.hist.push({d:$("#n-d").value,a:$("#n-a").value,w:$("#n-w").value.trim(),t:$("#n-t").value.trim(),r:$("#n-r").checked});adding=false;save();rp();toast("Nota añadida");return}
  if(f.id==="aiForm"){const q=$("#aiq").value.trim();if(q)askOrSearch(q);return}
  if(f.id==="tareaForm"){C.tareas.push({id:"k"+Date.now(),t:$("#k-t").value.trim(),w:$("#k-w").value.trim()||prof.nombre,d:$("#k-d").value||TODAY,done:false});ui.tareaTab="pend";saveC();rp();$("#k-t").focus();toast("Tarea añadida")}
  if(f.id==="perfForm"){["nombre","cargo","email","ext","lugar","atencion"].forEach(k=>prof[k]=$("#pp-"+k).value.trim());prof.nombre=SES?YO:(prof.nombre||YO);saveP();ui.perfEdit=false;route();toast("Perfil guardado")}
  if(f.id==="centroForm"){const k=f.dataset.k;f.querySelectorAll("input[data-f]").forEach(i=>C.centro[k][i.dataset.f]=i.value.trim());saveC();ui.centroEdit=null;rp();toast("Información del centro guardada")}
});
function renderMe(){
  const el=$("#meMenu");$("#meBtn").setAttribute("aria-expanded",!!ui.meOpen);
  if(!ui.meOpen){el.hidden=true;return}
  el.innerHTML=`<div class="menu-h"><span class="av">${initials(prof.nombre)}</span><div style="min-width:0"><b>${esc(prof.nombre)}</b><small>${esc(prof.cargo)}</small></div></div>
   <a class="mi" role="menuitem" href="#perfil">${svg("perfil")}Mi perfil</a>
   <a class="mi" role="menuitem" href="#centro">${svg("centro")}Información del centro</a>
   <a class="mi" role="menuitem" href="#tareas">${svg("tareas")}Mis tareas</a>
   <hr><button class="mi" role="menuitem" data-me="theme">${svg(document.documentElement.getAttribute("data-theme")==="dark"?"sun":"moon")}${document.documentElement.getAttribute("data-theme")==="dark"?"Modo claro":"Modo oscuro"}</button>
   ${ui.esAdmin?`<a class="mi" role="menuitem" href="/admin">${svg("centro")}Administración</a>`:""}
   <button class="mi" role="menuitem" data-me="logout">${svg("perfil")}Cerrar sesión</button>`;
  el.hidden=false;
}
const closeMe=()=>{if(ui.meOpen){ui.meOpen=false;renderMe()}};
$("#meBtn").addEventListener("click",e=>{e.stopPropagation();closeNotif();ui.meOpen=!ui.meOpen;renderMe()});
$("#meMenu").addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-me]");if(b&&b.dataset.me==="logout"){fetch("/api/logout",{method:"POST"}).finally(()=>{location.href="/login"});return}if(b){setTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark",true);renderMe();if(cur==="perfil")rp();return}if(e.target.closest("a"))closeMe()});
document.addEventListener("click",()=>closeMe());

$("#alarm").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b)act(b)});
$("#edForm").addEventListener("submit",e=>{e.preventDefault();if(!ED)return;const msg=ED.onSave(readEditor());closeEditor();saveC();refreshView();updateBadges();toast(msg||"Guardado")});
$("#edForm").addEventListener("click",e=>{if(e.target.id==="edCancel")closeEditor();if(e.target.id==="edDel"){if(e.target.dataset.arm){ED.onDelete();closeEditor();saveC();refreshView();updateBadges();toast("Eliminado")}else{e.target.dataset.arm=1;e.target.textContent="¿Seguro? Pulsa otra vez";e.target.classList.add("arm")}}});
$("#edModal").addEventListener("click",e=>{if(e.target.id==="edModal")closeEditor()});
$("#notif").addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-act]");if(b){if(b.tagName==="A")e.preventDefault();act(b)}});
$("#chatPanel").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b)act(b)});
$("#chatPanel").addEventListener("keydown",e=>{if(e.target.id==="msgIn"&&e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#msgForm").requestSubmit()}});
$("#chatPanel").addEventListener("submit",e=>{e.preventDefault();const t=$("#msgIn").value.trim();if(!t)return;postMsg(ui.chan,prof.nombre,t);$("#msgIn").value="";renderChatPanel();$("#msgIn").focus()});
$("#fab").addEventListener("click",()=>ui.chatOpen?closeChat():openChat());
$("#bellBtn").addEventListener("click",e=>{e.stopPropagation();closeMe();ui.notifOpen=!ui.notifOpen;renderNotif()});
document.addEventListener("click",e=>{if(ui.notifOpen&&!e.target.closest("#notif")&&!e.target.closest("#bellBtn"))closeNotif()});
function setNav(open){$("#shell").classList.toggle("navopen",open);$("#scrim").hidden=!open}
$("#hambBtn").addEventListener("click",()=>setNav(true));
$("#scrim").addEventListener("click",()=>setNav(false));
function setCollapsed(c){$("#shell").classList.toggle("collapsed",c);$("#collapseBtn").setAttribute("aria-label",c?"Expandir menú":"Contraer menú");$("#collapseBtn .lbl").textContent=c?"Expandir menú":"Contraer menú";$("#collapseBtn").title=c?"Expandir menú":"";try{localStorage.setItem("concodo-collapsed",c?"1":"0")}catch(e){}}
$("#collapseBtn").addEventListener("click",()=>setCollapsed(!$("#shell").classList.contains("collapsed")));
try{if(localStorage.getItem("concodo-collapsed")==="1")setCollapsed(true)}catch(e){}
$("#helpBtn").addEventListener("click",openHelp);
$("#helpCancel").addEventListener("click",closeHelp);
$("#helpModal").addEventListener("click",e=>{if(e.target.id==="helpModal")closeHelp()});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!$("#edModal").hidden){closeEditor();return}if(ui.meOpen){closeMe();return}if(!$("#helpModal").hidden)closeHelp();else if(ui.notifOpen)closeNotif();else if($("#shell").classList.contains("navopen"))setNav(false)});
$("#helpForm").addEventListener("submit",e=>{
  e.preventDefault();
  const tipo=(document.querySelector('input[name="htipo"]:checked')||{}).value||"otro";
  const m=postMsg("ayuda",prof.nombre,"",{tipo,lugar:$("#h-l").value.trim(),alumno:$("#h-a").value||null,det:$("#h-d").value.trim(),estado:"activa",por:null});
  closeHelp();toast("Alerta enviada a todo el claustro");openChat("ayuda");
  simulateResponders(m);
});

/* ---------- atajo de búsqueda ---------- */
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){const t=cur==="alumnos"?$("#alq"):cur==="inicio"?$("#hq"):null;if(t){e.preventDefault();t.focus()}}});

/* ---------- tema (claro / oscuro) ---------- */
function setTheme(t,store){
  document.documentElement.setAttribute("data-theme",t);
  const b=$("#themeBtn");b.innerHTML=svg(t==="dark"?"sun":"moon");
  const l=t==="dark"?"Cambiar a modo claro":"Cambiar a modo oscuro";b.setAttribute("aria-label",l);b.title=l;
  if(store){try{localStorage.setItem("concodo-theme",t)}catch(e){}}
}
$("#themeBtn").addEventListener("click",()=>setTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark",true));
let savedTheme=null;try{savedTheme=localStorage.getItem("concodo-theme")}catch(e){}
if(savedTheme!=="light"&&savedTheme!=="dark")savedTheme="light";
setTheme(savedTheme,false);

/* ---------- arranque ---------- */
sel=window.innerWidth>760?"a2":null;
route();renderChatPanel();updateBadges();

fetch("/api/yo").then(r=>r.json()).then(j=>{if(j.usuario&&j.usuario.rol==="admin")ui.esAdmin=true}).catch(()=>{});
