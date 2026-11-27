// Cucut en pruebas: sin usuario/contraseña por ahora (se quitó el Basic Auth).
// Se marca la respuesta como "noindex" para que no aparezca en buscadores
// mientras el enlace solo se comparte directamente con quien lo prueba.

export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    out.headers.set("Cache-Control", "private, no-store");
    return out;
  },
};
