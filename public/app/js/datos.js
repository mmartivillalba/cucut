/* ---------- sesión (la inyecta el Worker en /app/) ---------- */
// Nombre de quien ha entrado y centro con el que trabaja. Los datos locales se separan por centro y usuario.
const SES=window.CUCUT_SESION||null;
const YO=(SES&&SES.usuario&&SES.usuario.nombre)||"Amanda";
const CTX=SES?`-c${SES.centro.id}-u${SES.usuario.id}`:"";
// Datos guardados en el servidor para este centro y esta persona (los inyecta el Worker). Sin sesión, la app guarda en el navegador.
const DAT=SES?(window.CUCUT_DATOS||{}):null;

/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
const norm=s=>(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const initials=n=>n.split(" ").filter(Boolean).slice(0,2).map(p=>p[0]).join("").toUpperCase();
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const pd=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12)};
const TODAY=iso(new Date());
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const isWE=d=>d.getDay()===0||d.getDay()===6;
function wd(n){const d=pd(TODAY);while(isWE(d))d.setDate(d.getDate()+1);let k=Math.abs(n);const st=n>=0?1:-1;while(k>0){d.setDate(d.getDate()+st);if(!isWE(d))k--}return iso(d)}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fLong=s=>new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long"}).format(pd(s));
const fShort=s=>new Intl.DateTimeFormat("es-ES",{weekday:"short",day:"numeric",month:"short"}).format(pd(s)).replace(/\./g,"");
const fMon=s=>new Intl.DateTimeFormat("es-ES",{month:"short"}).format(pd(s)).replace(".","");
const fMonthY=s=>new Intl.DateTimeFormat("es-ES",{month:"long",year:"numeric"}).format(pd(s));
const fmt=d=>{const [y,m,dd]=d.split("-");return `${dd}/${m}/${y}`};
const whenLabel=d=>d===TODAY?"Hoy":d===addDays(TODAY,1)?"Mañana":cap(fShort(d));
const byDT=(a,b)=>(a.d+(a.h||"")).localeCompare(b.d+(b.h||""));
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,1900)}
const tipoCls=t=>({"Servicios sociales":"t-ss","AFA":"t-afa","Familias":"t-afa","Festivo":"t-sal","Evaluación":"t-ss","Salida":"t-afa"}[t]||"t-nee");

/* ---------- alumnos (datos de ejemplo) ---------- */
const AREAS=["Tutoría","Orientación / EAP","AFA","Servicios sociales","Salud","Familia","Dirección"];
const BLOCKS={
  basicos:{t:"Datos básicos y familia",f:["Fecha de nacimiento","Tutor/a","Convive con","Contacto principal","Contacto secundario","Idiomas en casa","Custodia / observaciones legales"]},
  nee:{t:"NEE y adaptaciones",f:["Diagnóstico / dictamen","Plan individualizado (PI)","Apoyos","Adaptaciones en aula","Profesionales externos"]},
  social:{t:"Servicios sociales y salud",f:["Servicios sociales","Becas y ayudas","Alergias","Medicación","Protocolos activos"]}
};
const SAMPLE=[
 {id:"a1",nombre:"Laia Puig Serra",curso:"5º Primaria A",tags:["NEE","AFA"],
  alertas:[{n:"warn",t:"Dislexia: no leer en voz alta sin avisar antes"}],
  basicos:{"Fecha de nacimiento":"14/03/2016","Tutor/a":"Marta Riera","Convive con":"Madre y abuela","Contacto principal":"Madre (Núria) · 600 000 111","Contacto secundario":"Abuela (Rosa) · 600 000 112","Idiomas en casa":"Catalán","Custodia / observaciones legales":"Custodia materna. El padre recoge viernes alternos."},
  nee:{"Diagnóstico / dictamen":"Dislexia (informe CDIAP, 2023)","Plan individualizado (PI)":"PI de lengua catalana y castellana, revisión en febrero","Apoyos":"SIEI no. Refuerzo de lectura 2 h/semana","Adaptaciones en aula":"Más tiempo en exámenes, enunciados leídos en voz alta, letra Arial 14","Profesionales externos":"Logopeda privada (martes)"},
  social:{"Servicios sociales":"Sin intervención","Becas y ayudas":"Beca comedor parcial","Alergias":"Ninguna conocida","Medicación":"—","Protocolos activos":"—"},
  hist:[
   {d:"2026-10-21",a:"Tutoría",w:"Marta Riera",t:"Reunión con la madre. Se acuerda revisar el PI en febrero y enviar lecturas adaptadas a casa."},
   {d:"2026-09-30",a:"AFA",w:"Coordinación extraescolares",t:"Se apunta a teatro los miércoles. La monitora conoce la adaptación de lectura."}
  ]},
 {id:"a2",nombre:"Youssef El Amrani",curso:"2º ESO B",tags:["Servicios sociales","AFA"],
  alertas:[{n:"warn",t:"Seguimiento de absentismo: avisar a tutoría si falta sin justificar"}],
  basicos:{"Fecha de nacimiento":"02/07/2013","Tutor/a":"Jordi Camps","Convive con":"Padres y 3 hermanos","Contacto principal":"Padre (Mohamed) · 600 000 221","Contacto secundario":"Hermana mayor (Salma) · 600 000 222","Idiomas en casa":"Árabe dariya, castellano","Custodia / observaciones legales":"—"},
  nee:{"Diagnóstico / dictamen":"—","Plan individualizado (PI)":"—","Apoyos":"Aula de acogida hasta 2025","Adaptaciones en aula":"—","Profesionales externos":"—"},
  social:{"Servicios sociales":"Expediente abierto en SSB. Referente: educadora social (Anna)","Becas y ayudas":"Beca comedor completa, ayuda material escolar","Alergias":"—","Medicación":"—","Protocolos activos":"Protocolo de absentismo (fase 1)"},
  hist:[
   {d:"2026-10-28",a:"Servicios sociales",w:"Anna (SSB)",t:"Coordinación trimestral. La familia colabora. Se valora reducir el seguimiento si mantiene asistencia en noviembre.",r:true},
   {d:"2026-10-05",a:"Tutoría",w:"Jordi Camps",t:"6 faltas sin justificar en septiembre. Llamada al padre, explica problemas de horario por trabajo."},
   {d:"2026-09-18",a:"AFA",w:"Junta AFA",t:"Se le ofrece plaza gratuita en fútbol sala. Acepta."}
  ]},
 {id:"a3",nombre:"Martina Gómez Vidal",curso:"P5 B",tags:["Salud"],
  alertas:[{n:"crit",t:"ALERGIA GRAVE a frutos secos. Autoinyector de adrenalina en secretaría y en la mochila"}],
  basicos:{"Fecha de nacimiento":"22/01/2021","Tutor/a":"Clara Soler","Convive con":"Padres","Contacto principal":"Madre (Elena) · 600 000 331","Contacto secundario":"Padre (Raúl) · 600 000 332","Idiomas en casa":"Castellano, catalán","Custodia / observaciones legales":"—"},
  nee:{"Diagnóstico / dictamen":"—","Plan individualizado (PI)":"—","Apoyos":"—","Adaptaciones en aula":"Sin frutos secos en celebraciones de clase","Profesionales externos":"Alergóloga, Hospital Parc Taulí"},
  social:{"Servicios sociales":"—","Becas y ayudas":"—","Alergias":"Frutos secos (anafilaxia). Trazas incluidas","Medicación":"Adrenalina autoinyectable 150 µg","Protocolos activos":"Protocolo de alergias y menú sin frutos secos en comedor"},
  hist:[{d:"2026-09-08",a:"Salud",w:"Enfermería escolar",t:"Formación al claustro y monitores de comedor sobre uso del autoinyector."}]},
 {id:"a4",nombre:"Pol Ferrer Casas",curso:"4º ESO A",tags:["NEE"],
  alertas:[{n:"warn",t:"TEA: avisar con antelación de cambios de aula o de horario"}],
  basicos:{"Fecha de nacimiento":"11/11/2010","Tutor/a":"Sílvia Mas","Convive con":"Madre","Contacto principal":"Madre (Montse) · 600 000 441","Contacto secundario":"Tía (Pilar) · 600 000 442","Idiomas en casa":"Catalán","Custodia / observaciones legales":"—"},
  nee:{"Diagnóstico / dictamen":"Trastorno del espectro autista (dictamen EAP)","Plan individualizado (PI)":"PI global, revisado en octubre 2026","Apoyos":"SIEI 6 h/semana, vetllador/a en patio","Adaptaciones en aula":"Sitio fijo cerca de la puerta, anticipación visual de la agenda, auriculares permitidos","Profesionales externos":"Psicóloga en CSMIJ"},
  social:{"Servicios sociales":"—","Becas y ayudas":"Ayuda NEE del Ministerio","Alergias":"—","Medicación":"—","Protocolos activos":"—"},
  hist:[
   {d:"2026-10-14",a:"Orientación / EAP",w:"EAP Sabadell",t:"Revisión del PI. Buen progreso en matemáticas. Se trabaja la orientación post-ESO (FP de informática)."},
   {d:"2026-09-25",a:"Tutoría",w:"Sílvia Mas",t:"Conflicto en el patio con dos compañeros de 3º. Se hace mediación. Se refuerza la presencia del vetllador."}
  ]},
 {id:"a5",nombre:"Aina Rodríguez López",curso:"1º Primaria B",tags:["Servicios sociales","Salud"],
  alertas:[{n:"crit",t:"Orden de alejamiento: el padre NO puede recogerla. Llamar a dirección si aparece"}],
  basicos:{"Fecha de nacimiento":"05/06/2019","Tutor/a":"Laura Pujol","Convive con":"Madre y hermano","Contacto principal":"Madre (Sandra) · 600 000 551","Contacto secundario":"Abuelo materno (Antonio) · 600 000 552","Idiomas en casa":"Castellano","Custodia / observaciones legales":"Custodia exclusiva materna. Copia de la resolución judicial en dirección."},
  nee:{"Diagnóstico / dictamen":"—","Plan individualizado (PI)":"—","Apoyos":"—","Adaptaciones en aula":"—","Profesionales externos":"Psicóloga infantil (EAIA)"},
  social:{"Servicios sociales":"Seguimiento EAIA","Becas y ayudas":"Beca comedor completa","Alergias":"—","Medicación":"Inhalador (asma leve) en la mochila","Protocolos activos":"Protocolo de protección de menores"},
  hist:[{d:"2026-10-02",a:"Dirección",w:"Dirección",t:"Reunión con EAIA. Se actualiza la lista de personas autorizadas a recogerla.",r:true}]},
 {id:"a6",nombre:"Hugo Navarro Ruiz",curso:"6º Primaria A",tags:["NEE"],
  alertas:[],
  basicos:{"Fecha de nacimiento":"30/08/2015","Tutor/a":"David Roca","Convive con":"Padres y hermana","Contacto principal":"Madre (Isabel) · 600 000 661","Contacto secundario":"Padre (Óscar) · 600 000 662","Idiomas en casa":"Castellano","Custodia / observaciones legales":"—"},
  nee:{"Diagnóstico / dictamen":"TDAH tipo combinado","Plan individualizado (PI)":"Medidas universales y adicionales, sin PI","Apoyos":"—","Adaptaciones en aula":"Exámenes fraccionados, pausas activas, agenda revisada al final del día","Profesionales externos":"Neuropediatra"},
  social:{"Servicios sociales":"—","Becas y ayudas":"—","Alergias":"—","Medicación":"Metilfenidato por la mañana (en casa)","Protocolos activos":"—"},
  hist:[{d:"2026-10-19",a:"Familia",w:"Madre",t:"Informa de ajuste en la medicación. Pide observar la concentración las próximas dos semanas."}]},
 {id:"a7",nombre:"Sofía Morales Pérez",curso:"3º ESO C",tags:["Servicios sociales"],
  alertas:[{n:"warn",t:"Situación de duelo reciente. Derivar a orientación ante cualquier señal"}],
  basicos:{"Fecha de nacimiento":"17/04/2012","Tutor/a":"Pere Valls","Convive con":"Padre","Contacto principal":"Padre (Luis) · 600 000 771","Contacto secundario":"Tía (Carmen) · 600 000 772","Idiomas en casa":"Castellano","Custodia / observaciones legales":"—"},
  nee:{"Diagnóstico / dictamen":"—","Plan individualizado (PI)":"—","Apoyos":"Sesiones con orientadora cada 15 días","Adaptaciones en aula":"Flexibilidad en entregas este trimestre","Profesionales externos":"Psicóloga (CSMIJ)"},
  social:{"Servicios sociales":"Primera acogida en SSB","Becas y ayudas":"—","Alergias":"—","Medicación":"—","Protocolos activos":"—"},
  hist:[{d:"2026-10-09",a:"Orientación / EAP",w:"Orientadora",t:"Primera entrevista. Se acuerdan sesiones quincenales y contacto con CSMIJ.",r:true}]},
 {id:"a8",nombre:"Biel Martí Coll",curso:"5º Primaria A",tags:["AFA"],
  alertas:[],
  basicos:{"Fecha de nacimiento":"09/12/2016","Tutor/a":"Marta Riera","Convive con":"Custodia compartida (semanas alternas)","Contacto principal":"Madre (Gemma) · 600 000 881","Contacto secundario":"Padre (Xavi) · 600 000 882","Idiomas en casa":"Catalán","Custodia / observaciones legales":"Enviar comunicaciones a ambos progenitores"},
  nee:{"Diagnóstico / dictamen":"—","Plan individualizado (PI)":"—","Apoyos":"—","Adaptaciones en aula":"—","Profesionales externos":"—"},
  social:{"Servicios sociales":"—","Becas y ayudas":"—","Alergias":"Intolerancia a la lactosa","Medicación":"—","Protocolos activos":"Menú sin lactosa en comedor"},
  hist:[{d:"2026-10-01",a:"AFA",w:"Coordinación acogida matinal",t:"Usa acogida matinal las semanas que está con el padre."}]}
];

/* ---------- centro (datos de ejemplo) ---------- */
function sampleCentro(){
  const mail=n=>norm(n).replace(/[^a-z ]/g,"").trim().split(/\s+/).join(".")+"@centro.example";
  const doc=(id,n,cargo,esp,tut)=>({id,n,cargo,esp,tut,mail:mail(n)});
  return {
   docentes:[
    doc("d1","Neus Bosch","Directora","Lengua castellana","—"),
    doc("d2","Ramon Fité","Jefe de estudios","Matemáticas","—"),
    doc("d3","Elena Prat","Orientadora","Orientación educativa","—"),
    doc("d4","Toni Sala","Maestro de SIEI","Educación especial","—"),
    doc("d5","Mireia Gil","Tutora","Educación infantil","P3 A"),
    doc("d6","Clara Soler","Tutora","Educación infantil","P5 B"),
    doc("d7","Laura Pujol","Tutora","Educación primaria","1º Primaria B"),
    doc("d8","Joan Ribas","Tutor","Educación primaria","3º Primaria A"),
    doc("d9","Marta Riera","Tutora · coord. ciclo superior","Educación primaria","5º Primaria A"),
    doc("d10","David Roca","Tutor","Educación primaria","6º Primaria A"),
    doc("d11","Jordi Camps","Tutor","Matemáticas","2º ESO B"),
    doc("d12","Pere Valls","Tutor","Biología y geología","3º ESO C"),
    doc("d13","Sílvia Mas","Tutora","Lengua catalana","4º ESO A"),
    doc("d14","Júlia Ferrer","Docente","Inglés","—"),
    doc("d15","Àlex Mir","Docente","Educación física","—")
   ],
   grupos:[
    {id:"g1",n:"P3 A",etapa:"Infantil",tutor:"Mireia Gil",al:20,aula:"Aula 1 · planta baja",tf:"Martes 16:30–17:30",eq:"Mireia Gil · Júlia Ferrer (inglés) · Àlex Mir (psicomotricidad)"},
    {id:"g2",n:"P5 B",etapa:"Infantil",tutor:"Clara Soler",al:22,aula:"Aula 4 · planta baja",tf:"Jueves 16:30–17:30",eq:"Clara Soler · Júlia Ferrer (inglés) · Àlex Mir (psicomotricidad)"},
    {id:"g3",n:"1º Primaria B",etapa:"Primaria",tutor:"Laura Pujol",al:24,aula:"Aula 7 · 1ª planta",tf:"Lunes 16:30–17:30",eq:"Laura Pujol · Júlia Ferrer (inglés) · Àlex Mir (educación física)"},
    {id:"g4",n:"3º Primaria A",etapa:"Primaria",tutor:"Joan Ribas",al:25,aula:"Aula 9 · 1ª planta",tf:"Miércoles 16:30–17:30",eq:"Joan Ribas · Júlia Ferrer (inglés) · Àlex Mir (educación física)"},
    {id:"g5",n:"5º Primaria A",etapa:"Primaria",tutor:"Marta Riera",al:25,aula:"Aula 12 · 1ª planta",tf:"Martes 16:30–17:30",eq:"Marta Riera · Júlia Ferrer (inglés) · Àlex Mir (educación física) · Toni Sala (refuerzo)"},
    {id:"g6",n:"6º Primaria A",etapa:"Primaria",tutor:"David Roca",al:26,aula:"Aula 13 · 1ª planta",tf:"Jueves 16:30–17:30",eq:"David Roca · Júlia Ferrer (inglés) · Àlex Mir (educación física)"},
    {id:"g7",n:"2º ESO B",etapa:"ESO",tutor:"Jordi Camps",al:28,aula:"Aula 22 · 2ª planta",tf:"Miércoles 15:00–16:00",eq:"Jordi Camps (mates) · Sílvia Mas (catalán) · Pere Valls (biología) · Júlia Ferrer (inglés)"},
    {id:"g8",n:"3º ESO C",etapa:"ESO",tutor:"Pere Valls",al:27,aula:"Aula 25 · 2ª planta",tf:"Lunes 15:00–16:00",eq:"Pere Valls (biología) · Jordi Camps (mates) · Sílvia Mas (catalán) · Júlia Ferrer (inglés)"},
    {id:"g9",n:"4º ESO A",etapa:"ESO",tutor:"Sílvia Mas",al:26,aula:"Aula 27 · 2ª planta",tf:"Viernes 12:00–13:00",eq:"Sílvia Mas (catalán) · Ramon Fité (mates) · Pere Valls (biología) · Toni Sala (SIEI)"}
   ],
   reuniones:[
    {id:"r1",d:wd(0),h:"17:30",t:"Comisión de atención a la diversidad (CAD)",tipo:"CAD",lugar:"Sala de reuniones",conv:"Jefatura de estudios",orden:["Seguimiento de los PI del primer trimestre","Nuevas derivaciones al EAP","Reparto de horas de SIEI"],acta:"",conf:true},
    {id:"r2",d:wd(1),h:"13:00",t:"Coordinación con Servicios Sociales",tipo:"Servicios sociales",lugar:"Despacho de dirección",conv:"Dirección",orden:["Seguimiento de absentismo (2º ESO B)","Actualización de casos con EAIA","Becas de comedor"],acta:"",conf:true},
    {id:"r3",d:wd(2),h:"17:00",t:"Claustro ordinario",tipo:"Claustro",lugar:"Biblioteca",conv:"Dirección",orden:["Lectura y aprobación del acta anterior","Plan de convivencia: propuestas","Salidas del 2º trimestre","Ruegos y preguntas"],acta:""},
    {id:"r4",d:wd(3),h:"16:30",t:"Coordinación de ciclo superior (5º y 6º)",tipo:"Coordinación",lugar:"Aula 12",conv:"Marta Riera",orden:["Preparación de la salida al museo de ciencias","Criterios de evaluación compartidos"],acta:""},
    {id:"r5",d:wd(4),h:"19:00",t:"Junta de la AFA",tipo:"AFA",lugar:"Sala polivalente",conv:"Presidencia de la AFA",orden:["Extraescolares del 2º trimestre","Festival de Navidad","Cuotas y ayudas"],acta:""},
    {id:"r6",d:wd(7),h:"17:00",t:"Reunión de familias de 2º ESO B",tipo:"Familias",lugar:"Aula 22",conv:"Jordi Camps",orden:["Funcionamiento del curso","Salidas y colonias","Turno de preguntas"],acta:""},
    {id:"r7",d:wd(11),h:"17:00",t:"Consejo escolar",tipo:"Consejo escolar",lugar:"Biblioteca",conv:"Dirección",orden:["Aprobación del presupuesto","Calendario de salidas","Informe de convivencia"],acta:""},
    {id:"r8",d:wd(14),h:"15:00",t:"Sesión de evaluación del 1er trimestre · ESO",tipo:"Evaluación",lugar:"Sala de reuniones",conv:"Jefatura de estudios",orden:["Evaluación por grupo","Alumnado con medidas adicionales","Informes a familias"],acta:""},
    {id:"r9",d:wd(-3),h:"17:30",t:"Comisión de atención a la diversidad (CAD)",tipo:"CAD",lugar:"Sala de reuniones",conv:"Jefatura de estudios",orden:["Revisión de casos","Coordinación con el EAP"],acta:"Se revisan 6 PI. Se acuerda derivar a 2 alumnos de 1º de Primaria al EAP. Se mantiene el horario de SIEI hasta enero.",conf:true},
    {id:"r10",d:wd(-5),h:"12:00",t:"Revisión del PI de Pol Ferrer (4º ESO A)",tipo:"Coordinación",lugar:"Aula de SIEI",conv:"Elena Prat",orden:["Seguimiento del PI","Orientación post-ESO"],acta:"Buen progreso en matemáticas. Se trabaja la orientación hacia FP de informática. Próxima revisión en enero.",conf:true},
    {id:"r11",d:wd(-8),h:"17:00",t:"Claustro ordinario",tipo:"Claustro",lugar:"Biblioteca",conv:"Dirección",orden:["Aprobación del acta anterior","Borrador del Plan de convivencia","Propuestas de salidas"],acta:"Se aprueba el acta anterior. Se presenta el borrador del Plan de convivencia. Se abre un plazo de dos semanas para enviar propuestas de salidas."}
   ],
   eventos:[
    {id:"e1",d:wd(3),t:"Último día para proponer salidas del 2º trimestre",tipo:"Centro"},
    {id:"e2",d:wd(6),t:"Salida de 5º Primaria al museo de ciencias",tipo:"Salida"},
    {id:"e3",d:wd(9),t:"Simulacro de evacuación",tipo:"Centro"},
    {id:"e4",d:wd(12),t:"Sesión de evaluación del 1er trimestre · Primaria",tipo:"Evaluación"},
    {id:"e5",d:"2026-12-08",t:"Festivo: la Inmaculada",tipo:"Festivo"},
    {id:"e6",d:wd(20),t:"Entrega de informes a las familias",tipo:"Familias"},
    {id:"e7",d:wd(22),t:"Festival de Navidad (con la AFA)",tipo:"Centro"}
   ],
   tareas:[
    {id:"k1",t:"Enviar el orden del día del claustro",w:YO,d:wd(1),done:false},
    {id:"k2",t:"Preparar el informe de absentismo de octubre para SSB",w:"Jordi Camps",d:wd(0),done:false},
    {id:"k3",t:"Actualizar la lista de personas autorizadas a recoger a Aina",w:"Dirección",d:wd(1),done:false},
    {id:"k4",t:"Pedir a la AFA la lista de inscritos en extraescolares",w:YO,d:wd(-1),done:false},
    {id:"k5",t:"Revisar el PI de Laia Puig antes de la CAD de febrero",w:YO,d:wd(40),done:false},
    {id:"k6",t:"Subir la PGA actualizada",w:"Dirección",d:wd(-4),done:true}
   ],
   ausencias:[
    {id:"x1",d:wd(0),doc:"Júlia Ferrer",mot:"Formación",cob:[{h:"9:30–10:30",g:"3º ESO C",c:"Ramon Fité"},{h:"12:00–13:00",g:"2º ESO B",c:"Àlex Mir"}]},
    {id:"x2",d:wd(0),doc:"Joan Ribas",mot:"Visita médica (mañana)",cob:[{h:"8:30–9:30",g:"3º Primaria A",c:"Toni Sala"},{h:"9:30–10:30",g:"3º Primaria A",c:"Por asignar"}]},
    {id:"x3",d:wd(1),doc:"Pere Valls",mot:"Asuntos propios",cob:[{h:"11:00–12:00",g:"3º ESO C",c:"Por asignar"},{h:"15:00–16:30",g:"4º ESO A",c:"Neus Bosch"}]}
   ],
   comunicados:[
    {t:"Salida al museo de ciencias: autorización",para:"Familias de 5º Primaria A",d:wd(2),est:"Programado"},
    {t:"Convocatoria del Consejo escolar",para:"Miembros del Consejo escolar",d:wd(4),est:"Borrador"},
    {t:"Festival de Navidad: cómo colaborar",para:"Todas las familias y la AFA",d:"",est:"Borrador"},
    {t:"Recordatorio: entrevistas de tutoría del 1er trimestre",para:"Todas las familias",d:wd(-2),est:"Enviado"},
    {t:"Menú del comedor de noviembre",para:"Todas las familias",d:wd(-5),est:"Enviado"}
   ],
   docs:[
    {id:"f1",t:"Proyecto educativo de centro (PEC)",desc:"Identidad, valores y objetivos del centro.",upd:"Junio 2025",url:""},
    {id:"f2",t:"Normas de organización y funcionamiento (NOFC)",desc:"Normas de convivencia, horarios y funcionamiento.",upd:"Septiembre 2026",url:""},
    {id:"f3",t:"Programación general anual (PGA) 2026-27",desc:"Objetivos y actuaciones del curso.",upd:"Octubre 2026",url:""},
    {id:"f4",t:"Plan de atención a la diversidad",desc:"Medidas universales, adicionales e intensivas.",upd:"Septiembre 2026",url:""},
    {id:"f5",t:"Plan de convivencia",desc:"Prevención y gestión de conflictos. En revisión.",upd:"Borrador",url:""},
    {id:"f6",t:"Proyecto lingüístico",desc:"Uso de las lenguas en el centro.",upd:"Junio 2024",url:""},
    {id:"f7",t:"Plan de acogida",desc:"Acogida de alumnado, familias y docentes nuevos.",upd:"Septiembre 2026",url:""},
    {id:"f8",t:"Calendario escolar 2026-27",desc:"Festivos, vacaciones y días de libre disposición.",upd:"Julio 2026",url:""}
   ],
   chat:sampleChat(),
   notifs:sampleNotifs(),
   centro:sampleCentroInfo(),
   protos:sampleProtos(),
   turnos:{}
  };
}
const ALERT_T={fuga:"Un alumno se ha ido del aula o del centro",medica:"Urgencia médica",conflicto:"Conflicto o agresión en clase",cubrir:"Necesito que alguien cubra mi aula ya",otro:"Otra urgencia"};
function sampleChat(){
  const now=Date.now(),m=n=>now-Math.round(n*60000);
  return {
   canales:[
    {id:"general",n:"Claustro",d:"Todo el equipo docente"},
    {id:"ayuda",n:"Ayuda urgente",d:"Alertas de ayuda inmediata. Suenan a todo el claustro",urg:true},
    {id:"infantil",n:"Infantil",d:"Equipo de P3 a P5"},
    {id:"primaria",n:"Primaria",d:"Equipo de 1º a 6º"},
    {id:"eso",n:"ESO",d:"Equipo de secundaria"},
    {id:"guardias",n:"Guardias",d:"Ausencias y sustituciones del día"},
    {id:"cad",n:"CAD",d:"Atención a la diversidad",conf:true},
    {id:"afa",n:"AFA y escuela",d:"Coordinación con la AFA"}
   ],
   msgs:[
    {id:"m1",c:"general",w:"Neus Bosch",ts:m(60*26),t:"Recordad que el claustro de esta semana es en la biblioteca. El orden del día está en Reuniones."},
    {id:"m2",c:"general",w:"Ramon Fité",ts:m(60*25),t:"¿Alguien tiene el proyector de la sala de reuniones? No lo encuentro."},
    {id:"m3",c:"general",w:"Àlex Mir",ts:m(60*24.9),t:"Lo tengo yo en el gimnasio, ahora lo subo."},
    {id:"m4",c:"guardias",w:"Ramon Fité",ts:m(300),t:"Hoy faltan Júlia (formación) y Joan (médico). La guardia de 9:30 en 3º Primaria A está por asignar. ¿Alguien libre?"},
    {id:"m5",c:"guardias",w:"Toni Sala",ts:m(290),t:"Cojo yo la de 8:30. La de 9:30 no puedo."},
    {id:"m6",c:"primaria",w:"Marta Riera",ts:m(200),t:"Para la salida al museo necesitamos dos acompañantes más. ¿Alguien de 6º se apunta?"},
    {id:"m7",c:"ayuda",w:"Pere Valls",ts:m(60*24*3),t:"",alert:{tipo:"conflicto",lugar:"Aula 25 · 2ª planta",alumno:null,det:"Pelea entre dos alumnos. Necesito a alguien ya.",estado:"resuelta",por:"Ramon Fité"}},
    {id:"m8",c:"ayuda",w:"Ramon Fité",ts:m(60*24*3-1),t:"Voy yo."},
    {id:"m9",c:"cad",w:"Elena Prat",ts:m(180),t:"Para la CAD traed las observaciones de los alumnos derivados. Los casos se comentan solo en este canal."},
    {id:"m10",c:"eso",w:"Jordi Camps",ts:m(120),t:"Youssef ha venido todos los días de la semana pasada. Buen avance."}
   ],
   read:{general:m(60*24.5),ayuda:now,infantil:now,primaria:m(300),eso:m(200),guardias:m(400),cad:m(200),afa:now}
  };
}
function sampleCentroInfo(){
  return {
   datos:{"Nombre":"Institut Escola Can Cucut","Código de centro":"08000000","Titularidad":"Pública","Dirección":"C/ de l'Exemple, 12 · 08200 Sabadell","Teléfono":"93 000 00 00","Correo":"secretaria@centro.example","Web":"https://centro.example","Curso escolar":"2026-27"},
   horarios:{"Horario lectivo":"8:30–13:00 y 15:00–16:30","Secretaría":"Lunes a viernes, 9:00–11:00","Acogida matinal (AFA)":"7:45–8:30","Comedor":"13:00–15:00","Extraescolares (AFA)":"16:30–18:00","Biblioteca":"Martes y jueves, 16:30–17:30"},
   contactos:[
    {n:"Emergencias",d:"Policía, bomberos y ambulancia",t:"112"},
    {n:"EAP",d:"Equipo de asesoramiento psicopedagógico",t:"93 000 00 11"},
    {n:"Servicios sociales básicos",d:"Educadora social de referencia: Anna",t:"93 000 00 12"},
    {n:"CSMIJ",d:"Salud mental infantil y juvenil",t:"93 000 00 13"},
    {n:"CAP del barrio",d:"Pediatría y enfermería escolar",t:"93 000 00 14"},
    {n:"Policía local",d:"Absentismo y entorno escolar",t:"93 000 00 15"},
    {n:"AFA",d:"Presidencia y coordinación de extraescolares",t:"afa@centro.example"}
   ]
  };
}
function sampleNotifs(){
  const now=Date.now(),m=n=>now-Math.round(n*60000);
  return [
   {id:"n1",ts:m(25),kind:"reunion",t:"La CAD empieza hoy a las 17:30",sub:"Sala de reuniones",href:"#reuniones",read:false},
   {id:"n2",ts:m(200),kind:"chat",t:"Marta Riera ha escrito en #Primaria",sub:"Necesitamos dos acompañantes para la salida",href:"chat:primaria",read:false},
   {id:"n3",ts:m(480),kind:"guardia",t:"Guardia sin cubrir: 9:30–10:30 en 3º Primaria A",sub:"Ausencia de Joan Ribas",href:"#guardias",read:false},
   {id:"n4",ts:m(60*20),kind:"tarea",t:"Tarea vencida: pedir a la AFA la lista de inscritos",sub:"Asignada a ti",href:"#tareas",read:false},
   {id:"n5",ts:m(60*30),kind:"ficha",t:"Nueva nota confidencial en la ficha de Youssef El Amrani",sub:"Anna (SSB) · Servicios sociales",href:"stu:a2",read:true},
   {id:"n6",ts:m(60*50),kind:"comunicado",t:"Comunicado enviado: recordatorio de entrevistas de tutoría",sub:"Todas las familias",href:"ncom",read:true}
  ];
}
const PROTOS=[
 {t:"Alergias y anafilaxia",resp:"Dirección y tutor/a",desc:"Alumnado con alergias graves o riesgo de anafilaxia.",pasos:["Identificar al alumno/a y su alergia en la ficha y en el comedor","Guardar el autoinyector en un lugar conocido por todo el equipo","Ante síntomas, administrar la adrenalina según el plan médico","Llamar al 112 y avisar a la familia","Registrar lo ocurrido en el historial del alumno/a"],m:s=>/alerg/i.test(s.social["Protocolos activos"]||"")},
 {t:"Absentismo",resp:"Tutor/a y jefatura de estudios",desc:"Faltas de asistencia reiteradas sin justificar.",pasos:["Registrar las faltas a diario","El tutor/a contacta con la familia ante faltas sin justificar","Entrevista con la familia y compromiso de asistencia","Si persiste, derivar a servicios sociales","Seguimiento mensual en la CAD"],m:s=>/absentismo/i.test(s.social["Protocolos activos"]||"")},
 {t:"Protección de menores",resp:"Dirección",desc:"Sospecha o constancia de maltrato o desprotección.",pasos:["Escuchar sin interrogar y anotar literalmente lo que dice el alumno/a","Comunicarlo de inmediato a dirección","Dirección valora y notifica a servicios sociales o al organismo de protección de la infancia; 112 si hay riesgo inmediato","No informar a la familia si eso puede poner en riesgo al menor","Registrarlo como información confidencial"],m:s=>/protecci/i.test(s.social["Protocolos activos"]||"")},
 {t:"Acoso escolar",resp:"Tutor/a, orientación y dirección",desc:"Situaciones de acoso entre iguales, también en línea.",pasos:["Recoger la comunicación y proteger a la víctima","Informar a dirección","Recoger información con entrevistas por separado","Valorar el caso y aplicar medidas","Informar a las familias y hacer seguimiento"],m:s=>/acoso/i.test(s.social["Protocolos activos"]||"")},
 {t:"Medicación en horario escolar",resp:"Tutor/a y secretaría",desc:"Alumnado que necesita medicación durante la jornada.",pasos:["Pedir la receta y la autorización firmada de la familia","Guardar la medicación etiquetada con nombre y dosis","Registrar cada administración","Revisar caducidades cada trimestre"],m:s=>{const v=s.social["Medicación"]||"";return !!v&&v!=="—"&&!/en casa/i.test(v)}},
 {t:"Accidente escolar",resp:"Docente presente y dirección",desc:"Lesiones o accidentes durante la jornada o en salidas.",pasos:["Atender al alumno/a y valorar la gravedad","Si es grave, llamar al 112","Avisar a la familia","Rellenar el parte de accidente","Registrarlo en el historial"],m:null}
];
const PROTO_KW=["alergia","absentismo","protección","acoso","inhalador, adrenalina",""];
const sampleProtos=()=>PROTOS.map((p,i)=>({id:"p"+(i+1),t:p.t,resp:p.resp,desc:p.desc,pasos:[...p.pasos],kw:PROTO_KW[i]}));
const TIPOS_EV=["Centro","Salida","Evaluación","Festivo","Familias"];
const TIPOS_R=["Claustro","CAD","Coordinación","Servicios sociales","Familias","AFA","Consejo escolar","Evaluación"];
const FRANJAS=["8:30–9:30","9:30–10:30","10:30–11:00 · Patio","11:00–12:00","12:00–13:00","15:00–16:30"];
const DIAS=["Lunes","Martes","Miércoles","Jueves","Viernes"];
const ICONS={
 alumnos:'<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>',
 clases:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
 reuniones:'<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M10.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/>',
 calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 claustro:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.7c2.4.6 4 2.4 4 5.3"/>',
 guardias:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 protocolos:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
 tareas:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
 comunicados:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 documentos:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
 chat:'<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 centro:'<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-5h6v5M8 11h.01M12 11h.01M16 11h.01"/>',
 perfil:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.2-2 3.2-3 5.5-3s4.3 1 5.5 3"/>',
 reset:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
 send:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 asistente:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
 inicio:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 grow:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 shrink:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
};
const ic=(k,c="")=>`<span class="ic ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg></span>`;
const svg=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
/* Logotipo de Cucut: silueta de cucut en un solo tono (hereda currentColor) */
const BIRD_D="M30.6 10.2C29.6 9.2 28.6 8.5 27.6 8.1C27 5.6 24.9 4.3 22.6 4.6C20.2 4.9 18.6 6.8 18.4 9.1C15.4 11.2 12.6 14 10.8 17.4L1.5 24.8C.6 25.6 1.5 27 2.5 26.6L12.4 21.6C15.4 22.6 19.4 22 22.2 19.6C25.4 16.9 26.9 13.6 27.3 10.9C28.5 10.7 29.6 10.6 30.6 10.2ZM23.6 6.75a.85 .85 0 1 0 .01 0ZM21.2 11C17.8 13.2 15 16 13.4 18.9C17 17 19.8 14.4 21.2 11Z";
const bird=(c="bird")=>`<svg class="${c}" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${BIRD_D}"/></svg>`;
