import { asegurarEsquema, superaLimite, sumaIntento, olvidaIntentos, centroDeLaApp, guardaDatoCentro, guardaPerfil } from "./db.js";
import {
  hashClave, compruebaClave, compruebaFalso, creaSesion, borraSesion, usuarioActual,
  cookie, cookieBorrada, segundosSesion,
} from "./auth.js";

const json = (datos, status = 200, extra = {}) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });

const json_ok = () => json({ ok: true });
const fallo = (mensaje, status = 400) => json({ error: mensaje }, status);

class ErrorApi extends Error {
  constructor(mensaje, status = 400) {
    super(mensaje);
    this.status = status;
  }
}

async function cuerpo(request, max = 20000) {
  const largo = Number(request.headers.get("Content-Length") || 0);
  if (largo > max) throw new ErrorApi("El envío es demasiado grande.", 413);
  try {
    const d = await request.json();
    if (d && typeof d === "object") return d;
  } catch {}
  throw new ErrorApi("No hemos entendido el envío. Recarga la página e inténtalo de nuevo.");
}

// Texto limpio con longitud máxima. Si es obligatorio y está vacío, avisa con el nombre del campo.
function texto(v, max, nombre, obligatorio = false) {
  const t = typeof v === "string" ? v.trim() : "";
  if (obligatorio && !t) throw new ErrorApi(`Falta ${nombre}.`);
  if (t.length > max) throw new ErrorApi(`${nombre[0].toUpperCase() + nombre.slice(1)} es demasiado largo (máximo ${max} caracteres).`);
  return t;
}

const reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const reUsuario = /^[a-z0-9._@-]{3,60}$/;

function validaClave(c) {
  if (typeof c !== "string" || c.length < 10) throw new ErrorApi("La contraseña necesita al menos 10 caracteres.");
  if (c.length > 200) throw new ErrorApi("La contraseña es demasiado larga.");
  return c;
}

function validaUsuario(v) {
  const u = texto(v, 60, "el usuario", true).toLowerCase();
  if (!reUsuario.test(u)) throw new ErrorApi("El usuario puede llevar letras sin tilde, números, punto, guion y arroba (entre 3 y 60 caracteres).");
  return u;
}

const ip = (request) => request.headers.get("CF-Connecting-IP") || "local";
const destinoDe = (rol) => (rol === "admin" ? "/admin" : "/app/");

export async function api(request, env, url) {
  const db = env.DB;
  const seguro = url.protocol === "https:";
  const metodo = request.method;
  const ruta = url.pathname;

  // Los envíos solo valen si vienen de nuestra propia web.
  if (metodo !== "GET" && metodo !== "HEAD") {
    const origen = request.headers.get("Origin");
    if (origen && new URL(origen).host !== url.host) return fallo("Envío no permitido.", 403);
  }

  try {
    await asegurarEsquema(db);

    // ---- Públicas ----
    if (metodo === "GET" && ruta === "/api/yo") {
      const u = await usuarioActual(db, request);
      if (u) return json({ usuario: { nombre: u.nombre, usuario: u.usuario, rol: u.rol }, centro: await centroDeLaApp(db), destino: destinoDe(u.rol) });
      const hay = await db.prepare("SELECT 1 AS x FROM usuarios LIMIT 1").first();
      return json({ usuario: null, necesitaSetup: !hay });
    }

    if (metodo === "POST" && ruta === "/api/setup") {
      const d = await cuerpo(request);
      const nombre = texto(d.nombre, 100, "el nombre", true);
      const usuario = validaUsuario(d.usuario);
      const hash = await hashClave(validaClave(d.password));
      const r = await db
        .prepare("INSERT INTO usuarios (usuario, nombre, rol, pass_hash) SELECT ?1, ?2, 'admin', ?3 WHERE NOT EXISTS (SELECT 1 FROM usuarios)")
        .bind(usuario, nombre, hash)
        .run();
      if (!r.meta.changes) return fallo("Ya existe una cuenta de administrador. Entra con ella.", 409);
      const u = await db.prepare("SELECT id FROM usuarios WHERE usuario = ?").bind(usuario).first();
      const token = await creaSesion(db, u.id);
      return json({ ok: true, destino: "/admin" }, 200, { "Set-Cookie": cookie(token, segundosSesion, seguro) });
    }

    if (metodo === "POST" && ruta === "/api/login") {
      const d = await cuerpo(request);
      const usuario = texto(d.usuario, 60, "el usuario", true).toLowerCase();
      const clave = typeof d.password === "string" ? d.password.slice(0, 200) : "";
      const kIp = `login:ip:${ip(request)}`;
      const kUs = `login:u:${usuario}`;
      if ((await superaLimite(db, kIp, 20)) || (await superaLimite(db, kUs, 8))) {
        return fallo("Demasiados intentos. Espera unos 15 minutos y vuelve a probar.", 429);
      }
      const u = await db.prepare("SELECT id, rol, pass_hash, activo FROM usuarios WHERE usuario = ?").bind(usuario).first();
      const bien = u ? await compruebaClave(clave, u.pass_hash) : await compruebaFalso(clave);
      if (!u || !bien || !u.activo) {
        await sumaIntento(db, kIp, 900);
        await sumaIntento(db, kUs, 900);
        return fallo("Usuario o contraseña incorrectos. Revisa los datos e inténtalo de nuevo.", 401);
      }
      await olvidaIntentos(db, kUs);
      await db.prepare("UPDATE usuarios SET ultimo_acceso = datetime('now') WHERE id = ?").bind(u.id).run();
      const token = await creaSesion(db, u.id);
      return json({ ok: true, destino: destinoDe(u.rol) }, 200, { "Set-Cookie": cookie(token, segundosSesion, seguro) });
    }

    if (metodo === "POST" && ruta === "/api/logout") {
      await borraSesion(db, request);
      return json({ ok: true }, 200, { "Set-Cookie": cookieBorrada(seguro) });
    }

    if (metodo === "POST" && ruta === "/api/demo") {
      const d = await cuerpo(request);
      if (d.web) return json({ ok: true }); // campo trampa para robots
      const k = `demo:ip:${ip(request)}`;
      if (await superaLimite(db, k, 5)) return fallo("Has enviado varias solicitudes seguidas. Prueba de nuevo dentro de un rato.", 429);
      const nombre = texto(d.nombre, 100, "tu nombre", true);
      const email = texto(d.email, 200, "tu email", true);
      if (!reEmail.test(email)) throw new ErrorApi("El email no parece correcto. Revísalo, por favor.");
      const centro = texto(d.centro, 150, "el nombre del centro", true);
      const cargo = texto(d.cargo, 100, "el cargo");
      const mensaje = texto(d.mensaje, 1000, "el mensaje");
      await db
        .prepare("INSERT INTO demos (nombre, email, centro, cargo, mensaje) VALUES (?, ?, ?, ?, ?)")
        .bind(nombre, email, centro, cargo, mensaje)
        .run();
      await sumaIntento(db, k, 3600);
      return json({ ok: true });
    }

    // ---- Datos de la app (cualquier persona con sesión) ----
    const yo = await usuarioActual(db, request);
    const ma = ruta.match(/^\/api\/app\/(alumnos|centro|perfil)$/);
    if (ma) {
      if (metodo !== "PUT") return fallo("No encontrado.", 404);
      if (!yo) return fallo("Tu sesión ha caducado. Vuelve a entrar.", 401);
      const clave = ma[1];
      const d = await cuerpo(request, 1500000);
      if (clave === "alumnos" ? !Array.isArray(d) : Array.isArray(d)) throw new ErrorApi("Los datos no tienen el formato esperado.");
      const json = JSON.stringify(d);
      if (json.length > 1500000) throw new ErrorApi("Los datos son demasiado grandes.", 413);
      if (clave === "perfil") await guardaPerfil(db, yo.id, json);
      else await guardaDatoCentro(db, (await centroDeLaApp(db)).id, clave, json);
      return json_ok();
    }

    // ---- Solo administración ----
    if (!ruta.startsWith("/api/admin/")) return fallo("No encontrado.", 404);
    if (!yo) return fallo("Tu sesión ha caducado. Vuelve a entrar.", 401);
    if (yo.rol !== "admin") return fallo("No tienes permiso para esto.", 403);

    const m = ruta.match(/^\/api\/admin\/(centros|usuarios|demos)(?:\/(\d+))?$/);
    if (!m) return fallo("No encontrado.", 404);
    const [, recurso, idTxt] = m;
    const id = idTxt ? Number(idTxt) : null;

    if (recurso === "centros") return await centros(db, metodo, id, request);
    if (recurso === "usuarios") return await usuarios(db, metodo, id, request, yo);
    return await demos(db, metodo, id, request);
  } catch (e) {
    if (e instanceof ErrorApi) return fallo(e.message, e.status);
    if (String(e && e.message).includes("UNIQUE")) return fallo("Ese usuario ya existe. Elige otro.", 409);
    console.error(e);
    return fallo("Algo ha fallado en el servidor. Inténtalo de nuevo en un momento.", 500);
  }
}

async function centros(db, metodo, id, request) {
  if (metodo === "GET" && !id) {
    const { results } = await db
      .prepare(
        `SELECT c.id, c.nombre, c.localidad, c.notas, c.activo, c.demo, c.creado,
                (SELECT COUNT(*) FROM usuarios u WHERE u.centro_id = c.id) AS n_usuarios
         FROM centros c ORDER BY c.nombre COLLATE NOCASE`
      )
      .all();
    return json({ centros: results });
  }
  if (metodo === "POST" && !id) {
    const d = await cuerpo(request);
    const nombre = texto(d.nombre, 150, "el nombre del centro", true);
    const r = await db
      .prepare("INSERT INTO centros (nombre, localidad, notas, activo) VALUES (?, ?, ?, ?)")
      .bind(nombre, texto(d.localidad, 100, "la localidad"), texto(d.notas, 1000, "las notas"), d.activo === false ? 0 : 1)
      .run();
    return json({ ok: true, id: r.meta.last_row_id }, 201);
  }
  if (metodo === "PUT" && id) {
    const d = await cuerpo(request);
    const nombre = texto(d.nombre, 150, "el nombre del centro", true);
    const r = await db
      .prepare("UPDATE centros SET nombre = ?, localidad = ?, notas = ?, activo = ? WHERE id = ?")
      .bind(nombre, texto(d.localidad, 100, "la localidad"), texto(d.notas, 1000, "las notas"), d.activo === false ? 0 : 1, id)
      .run();
    if (!r.meta.changes) return fallo("No encontramos ese centro.", 404);
    return json({ ok: true });
  }
  if (metodo === "DELETE" && id) {
    const c = await db.prepare("SELECT demo FROM centros WHERE id = ?").bind(id).first();
    if (c && c.demo) return fallo("El centro demo no se puede eliminar. Es el que usa la app con datos de ejemplo.", 409);
    const n = await db.prepare("SELECT COUNT(*) AS n FROM usuarios WHERE centro_id = ?").bind(id).first();
    if (n.n) return fallo("Este centro tiene usuarios. Elimínalos o muévelos a otro centro antes de borrarlo.", 409);
    await db.prepare("DELETE FROM centros WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return fallo("No encontrado.", 404);
}

async function usuarios(db, metodo, id, request, yo) {
  if (metodo === "GET" && !id) {
    const { results } = await db
      .prepare(
        `SELECT u.id, u.usuario, u.nombre, u.rol, u.centro_id, c.nombre AS centro, u.activo, u.creado, u.ultimo_acceso
         FROM usuarios u LEFT JOIN centros c ON c.id = u.centro_id
         ORDER BY u.rol, u.nombre COLLATE NOCASE`
      )
      .all();
    return json({ usuarios: results, yo: yo.id });
  }

  if ((metodo === "POST" && !id) || (metodo === "PUT" && id)) {
    const d = await cuerpo(request);
    const nombre = texto(d.nombre, 100, "el nombre", true);
    const usuario = validaUsuario(d.usuario);
    const rol = d.rol === "admin" ? "admin" : "centro";
    const activo = d.activo === false ? 0 : 1;
    let centroId = null;
    if (rol === "centro") {
      centroId = Number(d.centro_id);
      const c = Number.isInteger(centroId) && centroId > 0 ? await db.prepare("SELECT id FROM centros WHERE id = ?").bind(centroId).first() : null;
      if (!c) throw new ErrorApi("Elige el centro al que pertenece este usuario.");
    }

    if (metodo === "POST") {
      const hash = await hashClave(validaClave(d.password));
      const r = await db
        .prepare("INSERT INTO usuarios (usuario, nombre, rol, centro_id, pass_hash, activo) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(usuario, nombre, rol, centroId, hash, activo)
        .run();
      return json({ ok: true, id: r.meta.last_row_id }, 201);
    }

    if (id === yo.id && (rol !== "admin" || !activo)) {
      throw new ErrorApi("No puedes quitarte a ti mismo el rol de administrador ni desactivar tu cuenta.", 409);
    }
    const hay = await db.prepare("SELECT id FROM usuarios WHERE id = ?").bind(id).first();
    if (!hay) return fallo("No encontramos ese usuario.", 404);
    await db
      .prepare("UPDATE usuarios SET usuario = ?, nombre = ?, rol = ?, centro_id = ?, activo = ? WHERE id = ?")
      .bind(usuario, nombre, rol, centroId, activo, id)
      .run();
    const nueva = typeof d.password === "string" ? d.password : "";
    if (nueva) {
      await db.prepare("UPDATE usuarios SET pass_hash = ? WHERE id = ?").bind(await hashClave(validaClave(nueva)), id).run();
    }
    // Si cambia la contraseña o se desactiva, se cierran sus sesiones abiertas.
    if (nueva || !activo) await db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (metodo === "DELETE" && id) {
    if (id === yo.id) return fallo("No puedes eliminar tu propia cuenta.", 409);
    await db.prepare("DELETE FROM usuarios WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return fallo("No encontrado.", 404);
}

const ESTADOS_DEMO = ["nueva", "contactada", "cerrada"];

async function demos(db, metodo, id, request) {
  if (metodo === "GET" && !id) {
    const { results } = await db.prepare("SELECT * FROM demos ORDER BY id DESC LIMIT 500").all();
    return json({ demos: results });
  }
  if (metodo === "PUT" && id) {
    const d = await cuerpo(request);
    if (!ESTADOS_DEMO.includes(d.estado)) throw new ErrorApi("Estado no válido.");
    const r = await db.prepare("UPDATE demos SET estado = ? WHERE id = ?").bind(d.estado, id).run();
    if (!r.meta.changes) return fallo("No encontramos esa solicitud.", 404);
    return json({ ok: true });
  }
  if (metodo === "DELETE" && id) {
    await db.prepare("DELETE FROM demos WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return fallo("No encontrado.", 404);
}
