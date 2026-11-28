// Cucut: web comercial, inicio de sesión, panel de administración y la app (prototipo).
// Todo pasa por este Worker (run_worker_first), que decide quién ve qué.

import { api } from "./api.js";
import { asegurarEsquema } from "./db.js";
import { usuarioActual } from "./auth.js";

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

  if (enApp || enAdmin || p === "/login") {
    await asegurarEsquema(env.DB);
    const u = await usuarioActual(env.DB, request);
    if (p === "/login") {
      if (u) return redirige(u.rol === "admin" ? "/admin" : "/app/");
    } else {
      if (!u) return redirige(`/login?next=${encodeURIComponent(p)}`);
      if (enAdmin && u.rol !== "admin") return redirige("/app/");
      if (p === "/app") return redirige("/app/");
    }
  }

  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex, nofollow"); // se quitará cuando la web comercial salga a buscadores
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.set("X-Content-Type-Options", "nosniff");
  out.headers.set("X-Frame-Options", "DENY");
  out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return out;
}
