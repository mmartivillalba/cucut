// Panel de administración de Cucut: demos, centros y usuarios.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fecha = (s) => (s ? new Date(s.replace(" ", "T") + "Z").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "Nunca");

const estado = { tab: "demos", demos: [], centros: [], usuarios: [], yo: null };

async function llamada(metodo, ruta, datos) {
  const r = await fetch("/api/admin/" + ruta, {
    method: metodo,
    headers: datos ? { "Content-Type": "application/json" } : {},
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = "/login?next=/admin"; throw new Error("sesión"); }
  if (!r.ok) throw new Error(j.error || "No se ha podido completar la acción.");
  return j;
}

let tAviso;
function aviso(t) {
  const el = $("#aviso");
  el.textContent = t; el.hidden = false;
  clearTimeout(tAviso); tAviso = setTimeout(() => (el.hidden = true), 3200);
}

async function cargar() {
  const [d, c, u] = await Promise.all([llamada("GET", "demos"), llamada("GET", "centros"), llamada("GET", "usuarios")]);
  estado.demos = d.demos; estado.centros = c.centros; estado.usuarios = u.usuarios; estado.yo = u.yo;
  pinta();
}

function pinta() {
  document.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", b.dataset.t === estado.tab));
  const nuevas = estado.demos.filter((d) => d.estado === "nueva").length;
  $("#nDemos").hidden = !nuevas; $("#nDemos").textContent = nuevas;
  ({ demos: vistaDemos, centros: vistaCentros, usuarios: vistaUsuarios })[estado.tab]();
}

const tabla = (cab, filas, vacio) =>
  filas.length
    ? `<div class="tabla-w"><table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.join("")}</tbody></table></div>`
    : `<div class="tabla-w"><div class="vacio">${vacio}</div></div>`;

/* ---------- Demos ---------- */
function vistaDemos() {
  const filas = estado.demos.map((d) => `<tr>
    <td>${fecha(d.creado)}</td>
    <td><b>${esc(d.nombre)}</b><div class="sub"><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></div></td>
    <td>${esc(d.centro)}<div class="sub">${esc(d.cargo)}</div></td>
    <td><div class="largo">${esc(d.mensaje)}</div></td>
    <td><select data-demo="${d.id}" aria-label="Estado de la solicitud">${["nueva", "contactada", "cerrada"].map((e) => `<option value="${e}" ${e === d.estado ? "selected" : ""}>${e[0].toUpperCase() + e.slice(1)}</option>`).join("")}</select></td>
    <td class="acc"><button class="btn sm danger" data-borra-demo="${d.id}">Eliminar</button></td></tr>`);
  $("#panel").innerHTML = `<div class="cab"><h2>Solicitudes de demo</h2></div>` +
    tabla(["Fecha", "Persona", "Centro", "Mensaje", "Estado", ""], filas, "Cuando alguien pida una demo desde la web, aparecerá aquí.");
}

/* ---------- Centros ---------- */
function vistaCentros() {
  const filas = estado.centros.map((c) => `<tr>
    <td><b>${esc(c.nombre)}</b> ${c.demo ? '<span class="etq">Demo</span>' : ""}<div class="sub">${esc(c.localidad)}</div></td>
    <td><div class="largo">${esc(c.notas)}</div></td>
    <td>${c.n_usuarios}</td>
    <td><span class="etq ${c.activo ? "ok" : "off"}">${c.activo ? "Activo" : "Desactivado"}</span></td>
    <td class="acc"><button class="btn sm" data-edita-centro="${c.id}">Editar</button> ${c.demo ? "" : `<button class="btn sm danger" data-borra-centro="${c.id}">Eliminar</button>`}</td></tr>`);
  $("#panel").innerHTML = `<div class="cab"><h2>Centros</h2><button class="btn pri" data-nuevo-centro>Nuevo centro</button></div>` +
    tabla(["Centro", "Notas", "Usuarios", "Estado", ""], filas, "Aún no hay centros. Crea el primero con «Nuevo centro».");
}

function formCentro(c) {
  abreModal(`<h1 style="font-size:22px">${c ? "Editar centro" : "Nuevo centro"}</h1>
    <label>Nombre<input name="nombre" required maxlength="150" value="${esc(c?.nombre)}"></label>
    <label>Localidad<input name="localidad" maxlength="100" value="${esc(c?.localidad)}"></label>
    <label>Notas<small>Solo las ves tú</small><textarea name="notas" maxlength="1000">${esc(c?.notas)}</textarea></label>
    <label class="chk"><input type="checkbox" name="activo" ${!c || c.activo ? "checked" : ""}> Centro activo</label>`,
    async (d) => {
      const datos = { nombre: d.nombre, localidad: d.localidad, notas: d.notas, activo: !!d.activo };
      c ? await llamada("PUT", "centros/" + c.id, datos) : await llamada("POST", "centros", datos);
      aviso(c ? "Centro guardado." : "Centro creado.");
    });
}

/* ---------- Usuarios ---------- */
function vistaUsuarios() {
  const filas = estado.usuarios.map((u) => `<tr>
    <td><b>${esc(u.nombre)}</b><div class="sub">${esc(u.usuario)}</div></td>
    <td>${u.rol === "admin" ? '<span class="etq">Administrador</span>' : "Centro"}</td>
    <td>${esc(u.centro || "Todos")}</td>
    <td><span class="etq ${u.activo ? "ok" : "off"}">${u.activo ? "Activo" : "Desactivado"}</span></td>
    <td>${fecha(u.ultimo_acceso)}</td>
    <td class="acc"><button class="btn sm" data-edita-usuario="${u.id}">Editar</button>${u.id === estado.yo ? "" : ` <button class="btn sm danger" data-borra-usuario="${u.id}">Eliminar</button>`}</td></tr>`);
  $("#panel").innerHTML = `<div class="cab"><h2>Usuarios</h2><button class="btn pri" data-nuevo-usuario>Nuevo usuario</button></div>` +
    tabla(["Persona", "Rol", "Centro", "Estado", "Último acceso", ""], filas, "Aún no hay usuarios.");
}

const generaClave = () => {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(14));
  return [...b].map((x) => abc[x % abc.length]).join("");
};

function formUsuario(u) {
  const soyYo = u && u.id === estado.yo;
  const centros = estado.centros.filter((c) => c.activo || (u && u.centro_id === c.id));
  abreModal(`<h1 style="font-size:22px">${u ? "Editar usuario" : "Nuevo usuario"}</h1>
    <div class="fila">
      <label>Nombre<input name="nombre" required maxlength="100" value="${esc(u?.nombre)}"></label>
      <label>Usuario<small>Con él entra</small><input name="usuario" required maxlength="60" autocapitalize="none" spellcheck="false" value="${esc(u?.usuario)}"></label>
    </div>
    <div class="fila">
      <label>Rol<select name="rol" id="m-rol" ${soyYo ? "disabled" : ""}>
        <option value="centro" ${u?.rol !== "admin" ? "selected" : ""}>Centro</option>
        <option value="admin" ${u?.rol === "admin" ? "selected" : ""}>Administrador</option></select></label>
      <label id="m-centro-w">Centro<select name="centro_id"><option value="">Elige un centro</option>${centros.map((c) => `<option value="${c.id}" ${u?.centro_id === c.id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
    </div>
    <label>${u ? "Nueva contraseña" : "Contraseña"}<small>${u ? "Déjala vacía para no cambiarla. Si la cambias, se cierran sus sesiones." : "Al menos 10 caracteres"}</small>
      <div class="clave"><input name="password" id="m-clave" autocomplete="new-password" minlength="10" ${u ? "" : "required"}><button type="button" class="btn" id="m-gen">Generar</button></div></label>
    <label class="chk"><input type="checkbox" name="activo" ${!u || u.activo ? "checked" : ""} ${soyYo ? "disabled" : ""}> Usuario activo</label>`,
    async (d) => {
      const datos = { nombre: d.nombre, usuario: d.usuario, rol: soyYo ? "admin" : d.rol, centro_id: d.centro_id ? Number(d.centro_id) : null, password: d.password || undefined, activo: soyYo ? true : !!d.activo };
      u ? await llamada("PUT", "usuarios/" + u.id, datos) : await llamada("POST", "usuarios", datos);
      aviso(u ? "Usuario guardado." : "Usuario creado. Pásale su usuario y su contraseña.");
    });
  const ajusta = () => ($("#m-centro-w").hidden = $("#m-rol").value === "admin");
  $("#m-rol").addEventListener("change", ajusta); ajusta();
  $("#m-gen").addEventListener("click", () => { const i = $("#m-clave"); i.value = generaClave(); i.type = "text"; });
}

/* ---------- Modal ---------- */
let alGuardar = null;
function abreModal(html, guardar) {
  alGuardar = guardar;
  $("#mForm").innerHTML = html + `<div class="msg err" id="mErr" role="alert" hidden></div>
    <div class="acts"><button type="button" class="btn" id="mCancel">Cancelar</button><button class="btn pri" id="mOk">Guardar</button></div>`;
  $("#modal").hidden = false;
  const p = $("#mForm input:not([type=checkbox])"); if (p) p.focus();
}
const cierraModal = () => { $("#modal").hidden = true; alGuardar = null; };

$("#mForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!alGuardar) return;
  const btn = $("#mOk"); btn.disabled = true; $("#mErr").hidden = true;
  const fd = new FormData(e.target);
  const d = Object.fromEntries(fd);
  e.target.querySelectorAll("input[type=checkbox]").forEach((c) => (d[c.name] = c.checked));
  try { await alGuardar(d); cierraModal(); await cargar(); }
  catch (err) { $("#mErr").textContent = err.message; $("#mErr").hidden = false; btn.disabled = false; }
});
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.id === "mCancel") cierraModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) cierraModal(); });

/* ---------- Eventos ---------- */
document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { estado.tab = b.dataset.t; pinta(); }));

async function borra(ruta, texto) {
  if (!confirm(texto)) return;
  try { await llamada("DELETE", ruta); await cargar(); aviso("Eliminado."); } catch (e) { aviso(e.message); }
}

$("#panel").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const id = (a) => Number(b.dataset[a]);
  if ("nuevoCentro" in b.dataset) formCentro(null);
  else if (b.dataset.editaCentro) formCentro(estado.centros.find((c) => c.id === id("editaCentro")));
  else if (b.dataset.borraCentro) borra("centros/" + id("borraCentro"), "¿Eliminar este centro? No se puede deshacer.");
  else if ("nuevoUsuario" in b.dataset) formUsuario(null);
  else if (b.dataset.editaUsuario) formUsuario(estado.usuarios.find((u) => u.id === id("editaUsuario")));
  else if (b.dataset.borraUsuario) borra("usuarios/" + id("borraUsuario"), "¿Eliminar este usuario? Dejará de poder entrar y no se puede deshacer.");
  else if (b.dataset.borraDemo) borra("demos/" + id("borraDemo"), "¿Eliminar esta solicitud de demo?");
});

$("#panel").addEventListener("change", async (e) => {
  const s = e.target.closest("select[data-demo]"); if (!s) return;
  try { await llamada("PUT", "demos/" + s.dataset.demo, { estado: s.value }); await cargar(); } catch (err) { aviso(err.message); }
});

$("#salir").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "/login";
});

cargar().catch((e) => { if (e.message !== "sesión") $("#panel").innerHTML = `<div class="msg err">${esc(e.message)}</div>`; });
