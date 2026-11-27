// Protege Cucut con usuario y contraseña (HTTP Basic Auth) mientras está en pruebas.
// La contraseña es el secreto STAGING_PASSWORD del Worker (no está en el repo).
// Si el secreto no existe, no deja entrar a nadie.

const enc = new TextEncoder();

async function sameSecret(a, b) {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

function unauthorized() {
  return new Response("Acceso restringido", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Cucut — prueba con Amanda", charset="UTF-8"',
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env) {
    const expectedUser = env.STAGING_USER || "amanda";
    const expectedPass = env.STAGING_PASSWORD;
    if (!expectedPass) return unauthorized();

    const header = request.headers.get("Authorization") || "";
    if (!header.startsWith("Basic ")) return unauthorized();

    let user = "";
    let pass = "";
    try {
      const decoded = atob(header.slice(6));
      const i = decoded.indexOf(":");
      user = decoded.slice(0, i);
      pass = decoded.slice(i + 1);
    } catch {
      return unauthorized();
    }

    const ok = (await sameSecret(user, expectedUser)) & (await sameSecret(pass, expectedPass));
    if (!ok) return unauthorized();

    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    out.headers.set("Cache-Control", "private, no-store");
    return out;
  },
};
