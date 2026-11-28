/* ---------- almacenamiento ---------- */
const KEY="concodo-demo-v1"+CTX,CKEY="concodo-centro-v1"+CTX,PKEY="concodo-perfil"+CTX,AIKEY="concodo-ai"+CTX;
const PDEF={nombre:YO,cargo:"Gestión del centro",email:norm(YO).replace(/[^a-z ]/g,"").trim().split(/\s+/).join(".")+"@centro.example",ext:"Ext. 104",lugar:"Despacho de coordinación · planta baja",atencion:"Martes y jueves, 9:00–10:00",grupos:["g5","g7"],comisiones:["CAD","Comisión de convivencia"],prefs:{sonido:true,chat:true,tareas:true,resumen:false}};
const COMISIONES=["Equipo directivo","CAD","Comisión de convivencia","Consejo escolar","Comisión de salidas","Comisión TIC"];
/* Con sesión, los datos viven en el servidor (alumnos y centro compartidos, perfil de cada persona).
   Se envían tras una pausa breve para no mandar cada tecla. Sin sesión se guardan en el navegador. */
const _pend={},_tim={};
function empuja(clave,obj){_pend[clave]=obj;clearTimeout(_tim[clave]);_tim[clave]=setTimeout(()=>envia(clave),400)}
async function envia(clave){
  const obj=_pend[clave];if(obj===undefined)return;delete _pend[clave];
  try{const r=await fetch("/api/app/"+clave,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(obj)});
    if(r.status===401){toast("Tu sesión ha caducado. Vuelve a entrar para guardar.");return}
    if(!r.ok)throw 0}
  catch(e){toast("No se han podido guardar los cambios. Revisa tu conexión.")}
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")Object.keys(_pend).forEach(k=>{clearTimeout(_tim[k]);envia(k)})});
let data=load(), C=loadC(), prof=loadP();
if(!C.chat){C.chat=sampleChat();saveC()}
if(!C.notifs){C.notifs=sampleNotifs();saveC()}
if(!C.centro){C.centro=sampleCentroInfo();saveC()}
if(!C.protos){C.protos=sampleProtos();saveC()}
if(!C.turnos){C.turnos={};saveC()}
C.centro.contactos.forEach((c,i)=>{if(!c.id)c.id="c"+i});
let sel=null, query="", tagF=null, areaF=null, editing=null, adding=false;
let ui={al:{q:"",clase:"",etapa:"",edad:"",tag:"",alert:false,sort:"nombre"},stu:null,stuTab:"resumen",sessions:[],curS:null,ai:[],aiBusy:false,aiCtl:null,dayTab:"semana",delArm:null,perfEdit:false,centroEdit:null,resetArm:false,meOpen:false,chan:"general",chatOpen:false,chatMax:false,notifOpen:false,notifTab:"n",clase:null,reuTab:"prox",reuTipo:"",reuNew:false,actaEdit:null,guardDay:null,tareaTab:"pend",docEdit:null,profEdit:false,claustroQ:""};
try{ui.sessions=JSON.parse(localStorage.getItem(AIKEY)||"[]");ui.curS=ui.sessions[0]&&ui.sessions[0].id||null}catch(e){}
function load(){if(SES)return DAT.alumnos||structuredClone(SAMPLE);try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){}return structuredClone(SAMPLE)}
function save(){if(SES)return empuja("alumnos",data);try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
function loadC(){if(SES)return DAT.centro||sampleCentro();try{const s=localStorage.getItem(CKEY);if(s)return JSON.parse(s)}catch(e){}return sampleCentro()}
function saveC(){if(SES)return empuja("centro",C);try{localStorage.setItem(CKEY,JSON.stringify(C))}catch(e){}}
function loadP(){let s=null;if(SES)s=DAT.perfil||null;else try{s=JSON.parse(localStorage.getItem(PKEY)||"null")}catch(e){}s=s||{};return {...PDEF,...s,...(SES?{nombre:YO}:{}),prefs:{...PDEF.prefs,...(s.prefs||{})}}}
function saveP(){if(SES)return empuja("perfil",prof);try{localStorage.setItem(PKEY,JSON.stringify(prof))}catch(e){}}
// Primera vez en este centro o con esta persona: se guardan los datos de ejemplo en el servidor.
if(SES){if(!DAT.alumnos)save();if(!DAT.centro)saveC();if(!DAT.perfil)saveP()}

/* ---------- búsqueda de alumnos ---------- */
const tagCls=t=>({"NEE":"t-nee","Servicios sociales":"t-ss","Salud":"t-sal","AFA":"t-afa"}[t]||"t-afa");
function haystack(s){
  const parts=[s.nombre,s.curso,s.tags.join(" "),...s.alertas.map(a=>a.t)];
  for(const b of Object.keys(BLOCKS))for(const v of Object.values(s[b]||{}))parts.push(v);
  for(const h of s.hist)parts.push(h.t,h.a,h.w);
  return parts;
}
function match(s,q=query,tf=tagF){
  if(tf && !s.tags.includes(tf))return null;
  if(!q)return {snip:null};
  const terms=norm(q).split(/\s+/).filter(Boolean);
  const parts=haystack(s); const all=norm(parts.join(" · "));
  if(!terms.every(t=>all.includes(t)))return null;
  const head=norm(s.nombre+" "+s.curso);
  if(terms.every(t=>head.includes(t)))return {snip:null,score:2};
  const hit=parts.find(p=>terms.some(t=>norm(p).includes(t)));
  return {snip:hit,score:1};
}
function highlight(text,q=query){
  let out=esc(text.length>90?text.slice(0,90)+"…":text);
  for(const t of norm(q).split(/\s+/).filter(x=>x.length>1)){
    const n=norm(out); let i=n.indexOf(t);
    if(i>=0){out=out.slice(0,i)+"<mark>"+out.slice(i,i+t.length)+"</mark>"+out.slice(i+t.length);break}
  }
  return out;
}
const results=(q,tf)=>data.map(s=>({s,m:match(s,q,tf)})).filter(x=>x.m).sort((a,b)=>(b.m.score||0)-(a.m.score||0)||a.s.nombre.localeCompare(b.s.nombre));
const itemHTML=(s,m,q)=>`<button class="item" role="listitem" data-id="${s.id}" data-act="stu" aria-current="${s.id===sel}">
      <span class="av">${initials(s.nombre)}</span>
      <span><span class="nm">${esc(s.nombre)}</span><span class="meta">${esc(s.curso)}</span>
      ${m&&m.snip?`<span class="snip">${highlight(m.snip,q)}</span>`:""}
      <span class="flags">${s.alertas.some(a=>a.n==="crit")?'<span class="tag t-sal">Alerta</span>':""}${s.tags.map(t=>`<span class="tag ${tagCls(t)}">${t}</span>`).join("")}</span></span>
    </button>`;

/* ---------- Alumnos: listado y ficha ---------- */
const TAGS=["NEE","Servicios sociales","Salud","AFA"];
function ageOf(st){const v=(st.basicos||{})["Fecha de nacimiento"]||"";const m=v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(!m)return null;
  const t=pd(TODAY);let a=t.getFullYear()-+m[3];if(t.getMonth()+1<+m[2]||(t.getMonth()+1===+m[2]&&t.getDate()<+m[1]))a--;return a}
function etapaOf(st){const g=C.grupos.find(x=>x.n===st.curso);if(g)return g.etapa;return /^P\d/.test(st.curso)?"Infantil":/Primaria/i.test(st.curso)?"Primaria":/ESO/i.test(st.curso)?"ESO":""}
const tutorOf=st=>(st.basicos||{})["Tutor/a"]||(C.grupos.find(x=>x.n===st.curso)||{}).tutor||"—";
function alFiltered(){
  const F=ui.al;
  let L=data.map(st=>({st,age:ageOf(st),et:etapaOf(st),m:match(st,F.q,F.tag||null)})).filter(x=>x.m)
    .filter(x=>!F.clase||x.st.curso===F.clase).filter(x=>!F.etapa||x.et===F.etapa).filter(x=>!F.edad||String(x.age)===F.edad).filter(x=>!F.alert||x.st.alertas.length);
  const by={nombre:(a,b)=>a.st.nombre.localeCompare(b.st.nombre),clase:(a,b)=>a.st.curso.localeCompare(b.st.curso)||a.st.nombre.localeCompare(b.st.nombre),edad:(a,b)=>(a.age??99)-(b.age??99),alertas:(a,b)=>(b.st.alertas.some(x=>x.n==="crit")-a.st.alertas.some(x=>x.n==="crit"))||(b.st.alertas.length-a.st.alertas.length)||a.st.nombre.localeCompare(b.st.nombre)}[F.sort]||((a,b)=>0);
  return L.sort((a,b)=>(F.q?((b.m.score||0)-(a.m.score||0)):0)||by(a,b));
}
function alRows(){
  const L=alFiltered();
  return {n:L.length,html:L.length?L.map(({st,age,m})=>{const crit=st.alertas.filter(a=>a.n==="crit").length,warn=st.alertas.length-crit;
    return `<tr class="rowlink" data-act="stu" data-id="${st.id}"><td><span class="al-n"><span class="av">${initials(st.nombre)}</span><span style="min-width:0"><a href="#alumno-${st.id}"><b>${esc(st.nombre)}</b></a>${m.snip?`<small>${highlight(m.snip,ui.al.q)}</small>`:""}</span></span></td>
    <td>${esc(st.curso)}</td><td class="num">${age!=null?age+" años":"—"}</td><td class="hide-m">${esc(tutorOf(st))}</td>
    <td class="hide-m"><span class="flags" style="margin:0">${st.tags.map(t=>`<span class="tag ${tagCls(t)}">${t}</span>`).join("")||'<span class="due" style="display:inline">—</span>'}</span></td>
    <td>${crit?`<span class="pill p-crit">Importante</span>`:""}${warn?` <span class="pill p-warn">${warn} a tener en cuenta</span>`:""}${!st.alertas.length?'<span class="due" style="display:inline">—</span>':""}</td></tr>`}).join("")
    :`<tr><td colspan="6"><p class="empty" style="padding:24px 0">Ningún alumno coincide con estos filtros. <button class="link" data-act="al-clear">Quitar filtros</button></p></td></tr>`};
}
function renderAlumnos(){
  const F=ui.al, cursos=[...new Set([...C.grupos.map(g=>g.n),...data.map(x=>x.curso)])];
  const ages=[...new Set(data.map(ageOf).filter(a=>a!=null))].sort((a,b)=>a-b);
  const nF=["clase","etapa","edad","tag"].filter(k=>F[k]).length+(F.alert?1:0)+(F.q?1:0);
  const sel=(id,cur,opts,all)=>`<select id="${id}" class="fsel" aria-label="${all}"><option value="">${all}</option>${opts.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(cur)?"selected":""}>${esc(l)}</option>`}).join("")}</select>`;
  const R=alRows();
  return `<div class="pagehead"><div><h2>Alumnos</h2><p>${data.length} fichas · ${data.filter(x=>x.alertas.some(a=>a.n==="crit")).length} con alertas importantes</p></div><button class="btn primary" data-act="stu-new">+ Nuevo alumno</button></div>
  <div class="al-tools card">
   <label class="al-search">${svg("search")}<input id="alq" type="search" placeholder="Buscar por nombre, curso o palabra clave…" value="${esc(F.q)}" autocomplete="off" aria-label="Buscar alumno"></label>
   <div class="al-filters">
    ${sel("alClase",F.clase,cursos,"Todas las clases")}
    ${sel("alEtapa",F.etapa,["Infantil","Primaria","ESO"],"Todas las etapas")}
    ${sel("alEdad",F.edad,ages.map(a=>[String(a),a+" años"]),"Todas las edades")}
    ${sel("alTag",F.tag,TAGS,"Todas las etiquetas")}
    <label class="chk"><input type="checkbox" id="alAlert" ${F.alert?"checked":""}> Con alertas</label>
    <select id="alSort" class="fsel" aria-label="Ordenar"><option value="nombre" ${F.sort==="nombre"?"selected":""}>Ordenar por nombre</option><option value="clase" ${F.sort==="clase"?"selected":""}>Ordenar por clase</option><option value="edad" ${F.sort==="edad"?"selected":""}>Ordenar por edad</option><option value="alertas" ${F.sort==="alertas"?"selected":""}>Alertas primero</option></select>
   </div>
  </div>
  <p class="al-count"><span id="alcount">${R.n} ${R.n===1?"alumno":"alumnos"}</span>${nF?` · <button class="link" data-act="al-clear">Quitar filtros</button>`:""}</p>
  <div class="tblwrap"><table class="altable"><thead><tr><th>Alumno</th><th>Clase</th><th>Edad</th><th class="hide-m">Tutor/a</th><th class="hide-m">Etiquetas</th><th>Alertas</th></tr></thead><tbody id="altb">${R.html}</tbody></table></div>`;
}
const STU_TABS=[["resumen","Resumen"],["datos","Datos y familia"],["nee","NEE y adaptaciones"],["social","Servicios sociales y salud"],["historial","Historial"]];
const TAB_BLOCK={datos:"basicos",nee:"nee",social:"social"};
function blockHTML(st,k){
  const b=BLOCKS[k], ed=editing===k;
  const rows=b.f.map((f,i)=>ed?`<div class="edit-row"><dt>${f}</dt><textarea id="ed-${k}-${i}" data-f="${esc(f)}">${esc(st[k][f]||"")}</textarea></div>`:`<div><dt>${f}</dt><dd>${esc(st[k][f]||"—")}</dd></div>`).join("");
  return `<section class="block"><h3>${b.t}${ed?`<span class="toolbar"><button class="btn sm" data-act="blk-cancel">Cancelar</button><button class="btn sm primary" data-act="blk-save" data-k="${k}">Guardar</button></span>`:`<button class="btn sm" data-act="blk-edit" data-k="${k}">Editar</button>`}</h3><dl>${rows}</dl></section>`;
}
function histHTML(st){
  const hist=st.hist.filter(h=>!areaF||h.a===areaF).sort((a,b)=>b.d.localeCompare(a.d));
  return `<section class="block"><div class="hist-top"><h3 style="margin:0">Historial</h3>
     <span class="toolbar"><select id="areaF" class="fsel" aria-label="Filtrar por área"><option value="">Todas las áreas</option>${AREAS.map(a=>`<option ${a===areaF?"selected":""}>${a}</option>`).join("")}</select>
     ${adding?"":`<button class="btn primary sm" data-act="note-new">+ Añadir nota</button>`}</span></div>
     ${adding?`<form class="form" id="noteForm" style="box-shadow:none">
       <div class="row"><label>Fecha<input type="date" id="n-d" value="${TODAY}" required></label>
       <label>Área<select id="n-a">${AREAS.map(a=>`<option>${a}</option>`).join("")}</select></label>
       <label>Quién la escribe<input id="n-w" value="${esc(prof.nombre)}" required></label></div>
       <label>Nota<textarea id="n-t" placeholder="Qué ha pasado, qué se ha acordado, próximos pasos…" required></textarea></label>
       <div class="acts"><label class="check"><input type="checkbox" id="n-r"> Información confidencial</label>
       <button type="button" class="btn" data-act="note-cancel">Cancelar</button><button class="btn primary">Guardar nota</button></div></form>`:""}
     <ol class="timeline">${hist.length?hist.map(h=>`<li class="ev"><div><time datetime="${h.d}">${fmt(h.d)}</time></div>
       <div><span class="tag ${h.a==="AFA"?"t-afa":h.a==="Servicios sociales"?"t-ss":h.a==="Salud"?"t-sal":"t-nee"}">${esc(h.a)}</span> ${h.r?'<span class="lock">· Confidencial</span>':""}
       <div class="who">${esc(h.w)}</div><p>${esc(h.t)}</p></div></li>`).join(""):`<li class="empty">No hay notas${areaF?" de "+esc(areaF):""}.</li>`}</ol></section>`;
}
function renderFicha(){
  const st=data.find(x=>x.id===ui.stu);
  if(!st)return `<a class="backlink" href="#alumnos">← Alumnos</a><p class="empty">No encuentro esta ficha. Puede que se haya eliminado.</p>`;
  const age=ageOf(st), tab=ui.stuTab;
  const pick=[["basicos","Tutor/a"],["basicos","Contacto principal"],["basicos","Convive con"],["basicos","Custodia / observaciones legales"],["nee","Diagnóstico / dictamen"],["nee","Apoyos"],["nee","Adaptaciones en aula"],["social","Alergias"],["social","Medicación"],["social","Protocolos activos"],["social","Servicios sociales"]];
  const last=[...st.hist].sort((a,b)=>b.d.localeCompare(a.d)).slice(0,3);
  let body="";
  if(tab==="resumen")body=`<div class="hgrid" style="margin-top:0"><section class="block"><h3>Lo esencial</h3><dl>${pick.map(([k,f])=>`<div><dt>${f}</dt><dd>${esc((st[k]||{})[f]||"—")}</dd></div>`).join("")}</dl></section>
    <section class="block"><h3>Últimas notas <a href="#alumno-${st.id}-historial">Ver historial</a></h3>${last.length?`<ol class="timeline" style="margin:0">${last.map(h=>`<li class="ev"><div><time datetime="${h.d}">${fmt(h.d)}</time></div><div><span class="tag t-nee">${esc(h.a)}</span>${h.r?' <span class="lock">· Confidencial</span>':""}<div class="who">${esc(h.w)}</div><p>${esc(h.t)}</p></div></li>`).join("")}</ol>`:`<p class="due">Todavía no hay notas.</p>`}</section></div>`;
  else if(TAB_BLOCK[tab])body=`<div class="hgrid" style="margin-top:0">${blockHTML(st,TAB_BLOCK[tab])}</div>`;
  else body=histHTML(st);
  return `<a class="backlink" href="#alumnos">← Alumnos</a>
  <div class="fhead"><span class="av">${initials(st.nombre)}</span><div class="fh-main"><h2>${esc(st.nombre)}</h2><p class="sub">${esc(st.curso)}${age!=null?` · ${age} años`:""} · Tutor/a: ${esc(tutorOf(st))}</p><div class="flags">${st.tags.map(t=>`<span class="tag ${tagCls(t)}">${t}</span>`).join("")}</div></div>
   <div class="toolbar fh-acts"><button class="btn primary" data-act="note-new">+ Añadir nota</button><button class="btn" data-act="stu-edit" data-id="${st.id}">Editar</button>${SAMPLE_FN?`<button class="btn" data-act="stu-ask" data-id="${st.id}">${svg("spark")} Preguntar al asistente</button>`:""}
   ${ui.delArm==="alumno:"+st.id?`<button class="btn arm" data-act="del" data-k="alumno" data-id="${st.id}">¿Eliminar la ficha?</button>`:`<button class="ib del" data-act="del" data-k="alumno" data-id="${st.id}" aria-label="Eliminar ficha" title="Eliminar ficha">${svg("trash")}</button>`}</div></div>
  <div class="alerts">${st.alertas.map((a,i)=>`<div class="alert ${a.n}"><div style="flex:1;min-width:0"><b>${a.n==="crit"?"Importante":"A tener en cuenta"}</b>${esc(a.t)}</div><button class="ib del" data-act="alert-del" data-i="${i}" aria-label="Quitar alerta" title="Quitar alerta">${svg("trash")}</button></div>`).join("")}
   <div><button class="btn sm" data-act="alert-add">+ Añadir alerta</button></div></div>
  <nav class="subnav" aria-label="Secciones de la ficha">${STU_TABS.map(([k,l])=>`<a href="#alumno-${st.id}${k==="resumen"?"":"-"+k}" ${k===tab?'aria-current="page"':""}>${l}${k==="historial"?` <span class="qn">${st.hist.length}</span>`:""}</a>`).join("")}</nav>
  ${body}
  <p class="note">Ficha de ejemplo con datos inventados. Antes de introducir datos reales hay que decidir dónde se alojan y quién tiene acceso, porque son datos de menores con categoría especial según el RGPD.</p>`;
}
const SF=()=>[{k:"nombre",l:"Nombre y apellidos",req:1,full:1},{k:"curso",l:"Clase",type:"select",options:[...new Set([...C.grupos.map(g=>g.n),...data.map(x=>x.curso)])]},{k:"fnac",l:"Fecha de nacimiento (dd/mm/aaaa)",ph:"14/03/2016"},{k:"tags",l:"Etiquetas",type:"multi",options:TAGS}];
function goStudent(id){const h="alumno-"+id;if(location.hash.slice(1)===h)rp();else location.hash=h}
