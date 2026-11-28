// Contraseñas (PBKDF2 con WebCrypto) y sesiones con cookie.
// Cloudflare limita PBKDF2 a 100.000 iteraciones, que es el valor que se usa.

const ITERACIONES = 100000;
const COOKIE = "cucut_s";
const DIAS_SESION = 14;
const enc = new TextEncoder();

const aB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derivar(clave, sal, iter) {
  const k = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iter }, k, 256);
}

export async function hashClave(clave) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const h = await derivar(clave, sal, ITERACIONES);
  return `pbkdf2$${ITERACIONES}$${aB64(sal)}$${aB64(h)}`;
}

export async function compruebaClave(clave, guardado) {
  const [alg, iter, sal, h] = String(guardado).split("$");
  if (alg !== "pbkdf2") return false;
  const obtenido = new Uint8Array(await derivar(clave, deB64(sal), Number(iter)));
  const esperado = deB64(h);
  if (obtenido.length !== esperado.length) return false;
  let d = 0;
  for (let i = 0; i < obtenido.length; i++) d |= obtenido[i] ^ esperado[i];
  return d === 0;
}

// Se usa cuando el usuario no existe, para que tarde lo mismo que con uno que sí existe.
let falso = null;
export async function compruebaFalso(clave) {
  falso ||= hashClave("clave-que-no-existe");
  await compruebaClave(clave, await falso);
  return false;
}

async function sha256(texto) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(texto));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function leeCookie(request) {
  const c = request.headers.get("Cookie") || "";
  for (const parte of c.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === COOKIE) return v.join("=");
  }
  return null;
}

export function cookie(token, segundos, seguro) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${segundos}${seguro ? "; Secure" : ""}`;
}

export const cookieBorrada = (seguro) => cookie("", 0, seguro);
export const segundosSesion = DIAS_SESION * 86400;

export async function creaSesion(db, usuarioId) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const t = Math.floor(Date.now() / 1000);
  await db.prepare("DELETE FROM sesiones WHERE expira < ?").bind(t).run();
  await db
    .prepare("INSERT INTO sesiones (id, usuario_id, expira) VALUES (?, ?, ?)")
    .bind(await sha256(token), usuarioId, t + segundosSesion)
    .run();
  return token;
}

export async function borraSesion(db, request) {
  const token = leeCookie(request);
  if (token) await db.prepare("DELETE FROM sesiones WHERE id = ?").bind(await sha256(token)).run();
}

export async function usuarioActual(db, request) {
  const token = leeCookie(request);
  if (!token) return null;
  const u = await db
    .prepare(
      `SELECT u.id, u.usuario, u.nombre, u.rol, u.centro_id
       FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.id = ? AND s.expira > ? AND u.activo = 1`
    )
    .bind(await sha256(token), Math.floor(Date.now() / 1000))
    .first();
  return u || null;
}
