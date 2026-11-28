// Cucut: web comercial, inicio de sesión, panel de administración y la app (prototipo).
// Todo pasa por este Worker (run_worker_first), que decide quién ve qué.

import { api } from "./api.js";
import { asegurarEsquema } from "./db.js";
import { usuarioActual } from "./auth.js";
import { centroDeLaApp, datosDeLaApp } from "./db.js";

const redirige = (destino) => new Response(null, { status: 302, headers: { Location: destino, "Cache-Control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) return await api(request, env, url);
      return await pagina(request, env, url);
    } catch (e) {
      console.error(e);
      return new Response("Algo ha fallado. Inténtalo de nuevo en un momento.", { status: 500 });
    }
  },
};

async function pagina(request, env, url) {
  const p = url.pathname;
  const enApp = p === "/app" || p.startsWith("/app/");
  const enAdmin = p === "/admin" || p.startsWith("/admin/");

  let sesion = null;
  let datos = null;
  if (enApp || enAdmin || p === "/login") {
    await asegurarEsquema(env.DB);
    const u = await usuarioActual(env.DB, request);
    if (u && enApp) {
      const centro = await centroDeLaApp(env.DB);
      sesion = { usuario: { id: u.id, nombre: u.nombre, usuario: u.usuario, rol: u.rol }, centro: { id: centro.id, nombre: centro.nombre, demo: !!centro.demo } };
      datos = await datosDeLaApp(env.DB, centro.id, u.id);
    }
    if (p === "/login") {
      if (u) return redirige(u.rol === "admin" ? "/admin" : "/app/");
    } else {
      if (!u) return redirige(`/login?next=${encodeURIComponent(p)}`);
      if (enAdmin && u.rol !== "admin") return redirige("/app/");
      if (p === "/app") return redirige("/app/");
    }
  }

  const res = await env.ASSETS.fetch(request);
  const out = cabeceras(new Response(res.body, res));
  if (sesion && (out.headers.get("Content-Type") || "").includes("text/html")) {
    // La app lee quién ha entrado y con qué centro trabaja sin esperar a ninguna llamada.
    const esc = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
    return new HTMLRewriter().on("head", { element: (e) => e.prepend(`<script>window.CUCUT_SESION=${esc(sesion)};window.CUCUT_DATOS=${esc(datos || {})};</script>`, { html: true }) }).transform(out);
  }
  return out;
}

function cabeceras(out) {
  out.headers.set("X-Robots-Tag", "noindex, nofollow"); // se quitará cuando la web comercial salga a buscadores
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.set("X-Content-Type-Options", "nosniff");
  out.headers.set("X-Frame-Options", "DENY");
  out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return out;
}
