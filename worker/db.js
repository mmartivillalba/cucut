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
  `CREATE TABLE IF NOT EXISTS datos_centro (
    centro_id INTEGER NOT NULL REFERENCES centros(id) ON DELETE CASCADE,
    clave TEXT NOT NULL,
    json TEXT NOT NULL,
    actualizado TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (centro_id, clave)
  )`,
  `CREATE TABLE IF NOT EXISTS perfiles (
    usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    json TEXT NOT NULL,
    actualizado TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS intentos (
    clave TEXT PRIMARY KEY,
    n INTEGER NOT NULL,
    hasta INTEGER NOT NULL
  )`,
];

// Centro de demostración: existe siempre y es donde trabaja la app mientras los datos de la app sigan siendo de ejemplo.
// El nombre coincide con el del centro de los datos de ejemplo de public/app/js/datos.js.
const CENTRO_DEMO = {
  nombre: "Institut Escola Can Cucut",
  localidad: "Sabadell",
  notas: "Centro de demostración con datos ficticios. No se puede eliminar.",
};

let listo = null;
export function asegurarEsquema(db) {
  if (!listo) {
    listo = (async () => {
      await db.batch(ESQUEMA.map((s) => db.prepare(s)));
      // Columna añadida después de la primera versión; falla sin problema si ya existe.
      try {
        await db.prepare("ALTER TABLE centros ADD COLUMN demo INTEGER NOT NULL DEFAULT 0").run();
      } catch {}
      await db
        .prepare(
          `INSERT INTO centros (nombre, localidad, notas, demo)
           SELECT ?1, ?2, ?3, 1 WHERE NOT EXISTS (SELECT 1 FROM centros WHERE demo = 1)`
        )
        .bind(CENTRO_DEMO.nombre, CENTRO_DEMO.localidad, CENTRO_DEMO.notas)
        .run();
    })().catch((e) => {
      listo = null;
      throw e;
    });
  }
  return listo;
}

// Centro con el que trabaja la app. Por ahora todo el mundo entra en el centro demo.
// Cuando los datos de la app pasen a D1, aquí se devolverá el centro del propio usuario.
export async function centroDeLaApp(db) {
  return await db.prepare("SELECT id, nombre, demo FROM centros WHERE demo = 1 ORDER BY id LIMIT 1").first();
}

// Datos de la app (alumnos y centro, compartidos por el centro) y perfil de cada persona.
export async function datosDeLaApp(db, centroId, usuarioId) {
  const { results } = await db.prepare("SELECT clave, json FROM datos_centro WHERE centro_id = ?").bind(centroId).all();
  const perfil = await db.prepare("SELECT json FROM perfiles WHERE usuario_id = ?").bind(usuarioId).first();
  const d = {};
  for (const r of results) d[r.clave] = JSON.parse(r.json);
  if (perfil) d.perfil = JSON.parse(perfil.json);
  return d;
}

export async function guardaDatoCentro(db, centroId, clave, json) {
  await db
    .prepare(
      `INSERT INTO datos_centro (centro_id, clave, json) VALUES (?1, ?2, ?3)
       ON CONFLICT(centro_id, clave) DO UPDATE SET json = ?3, actualizado = datetime('now')`
    )
    .bind(centroId, clave, json)
    .run();
}

export async function guardaPerfil(db, usuarioId, json) {
  await db
    .prepare(
      `INSERT INTO perfiles (usuario_id, json) VALUES (?1, ?2)
       ON CONFLICT(usuario_id) DO UPDATE SET json = ?2, actualizado = datetime('now')`
    )
    .bind(usuarioId, json)
    .run();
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
