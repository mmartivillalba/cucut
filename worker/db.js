// Esquema de D1. Se crea solo la primera vez que arranca el Worker (CREATE IF NOT EXISTS),
// así no hay que ejecutar migraciones a mano mientras el esquema sea pequeño.

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS centros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    localidad TEXT NOT NULL DEFAULT '',
    notas TEXT NOT NULL DEFAULT '',
    activo INTEGER NOT NULL DEFAULT 1,
    creado TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('admin','centro')),
    centro_id INTEGER REFERENCES centros(id),
    pass_hash TEXT NOT NULL,
    activo INTEGER NOT NULL DEFAULT 1,
    creado TEXT NOT NULL DEFAULT (datetime('now')),
    ultimo_acceso TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sesiones (
    id TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    expira INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS demos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL,
    centro TEXT NOT NULL,
    cargo TEXT NOT NULL DEFAULT '',
    mensaje TEXT NOT NULL DEFAULT '',
    estado TEXT NOT NULL DEFAULT 'nueva',
    creado TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS intentos (
    clave TEXT PRIMARY KEY,
    n INTEGER NOT NULL,
    hasta INTEGER NOT NULL
  )`,
];

let listo = null;
export function asegurarEsquema(db) {
  if (!listo) {
    listo = db.batch(ESQUEMA.map((s) => db.prepare(s))).catch((e) => {
      listo = null;
      throw e;
    });
  }
  return listo;
}

const ahora = () => Math.floor(Date.now() / 1000);

// Límite sencillo de intentos por clave dentro de una ventana de tiempo.
export async function superaLimite(db, clave, max) {
  const r = await db.prepare("SELECT n, hasta FROM intentos WHERE clave = ?").bind(clave).first();
  return !!r && r.hasta > ahora() && r.n >= max;
}

export async function sumaIntento(db, clave, ventanaSeg) {
  const t = ahora();
  await db
    .prepare(
      `INSERT INTO intentos (clave, n, hasta) VALUES (?1, 1, ?2)
       ON CONFLICT(clave) DO UPDATE SET
         n = CASE WHEN hasta > ?3 THEN n + 1 ELSE 1 END,
         hasta = CASE WHEN hasta > ?3 THEN hasta ELSE ?2 END`
    )
    .bind(clave, t + ventanaSeg, t)
    .run();
}

export async function olvidaIntentos(db, clave) {
  await db.prepare("DELETE FROM intentos WHERE clave = ?").bind(clave).run();
}
