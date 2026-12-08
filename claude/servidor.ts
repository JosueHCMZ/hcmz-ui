import { request } from "node:http";

/* Ruta del MÓDULO para el panel embebido de Claude (fase 1, 7-dic-2026). El módulo la monta con una línea:

     // app/api/portal/claude/chat/route.ts
     export const POST = rutaClaude({ modulo: "inventario", correo: correoDePeticion });

   `correo(req)` = quién mira, como el módulo YA lo valida (JWT de Access o su sesión). Esta ruta:
     1. solo acepta POST del mismo origen (anti CSRF) y de alguien identificado (si no, 401);
     2. reenvía el cuerpo tal cual al portal POR DENTRO, sin pasar por Cloudflare:
          http://coolify-proxy/api/claude/desde-modulo · Host: portal.hcmz.online
          x-portal-claude: PORTAL_CLAUDE_SECRET · x-portal-persona: <correo> · x-portal-modulo: <id>
        (PORTAL_CLAUDE_URL lo cambia en desarrollo, p. ej. http://localhost:3000);
     3. devuelve lo que diga el portal. El portal decide todo lo demás (visibilidad, topes, herramientas).
   Nunca se manda el correo de nadie más ni se acepta un correo del navegador. */

export type OpcionesRutaClaude = {
  /** Id del módulo en el portal (el mismo de `claude={{ modulo }}` en el Shell). */
  modulo: string;
  /** Correo de quien mira (ya validado por el módulo) o null si no hay sesión. */
  correo: (req: Request) => Promise<string | null | undefined> | string | null | undefined;
};

const MAX_CUERPO = 600 * 1024;
/** Menos que los 100 s de Cloudflare y más que el plazo del portal (95 s con archivos). */
const ESPERA_MS = 98_000;

const respuesta = (status: number, cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

/** El pedido viene de esta misma web (Origin = Host). */
export function mismoOrigen(req: Request): boolean {
  const origen = req.headers.get("origin");
  if (!origen) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0]!.trim().toLowerCase();
    return new URL(origen).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

type Envio = (destino: URL, headers: Record<string, string>, cuerpo: string) => Promise<{ status: number; cuerpo: string } | null>;

const enviarReal: Envio = (destino, headers, cuerpo) =>
  new Promise((ok) => {
    let listo = false;
    const fin = (v: { status: number; cuerpo: string } | null) => {
      if (listo) return;
      listo = true;
      clearTimeout(reloj);
      ok(v);
    };
    const req = request({ hostname: destino.hostname, port: destino.port || 80, method: "POST", path: destino.pathname, headers: { ...headers, "content-length": String(Buffer.byteLength(cuerpo)) } }, (res) => {
      const partes: Buffer[] = [];
      res.on("data", (c: Buffer) => partes.push(c));
      res.on("end", () => fin({ status: res.statusCode ?? 502, cuerpo: Buffer.concat(partes).toString("utf8") }));
      res.on("error", () => fin(null));
    });
    const reloj = setTimeout(() => {
      req.destroy();
      fin(null);
    }, ESPERA_MS);
    req.on("error", () => fin(null));
    req.end(cuerpo);
  });

let envio: Envio = enviarReal;
/** Solo pruebas: reemplaza la llamada HTTP al portal. */
export function usarEnvioDePrueba(e: Envio | null) {
  envio = e ?? enviarReal;
}

export function rutaClaude(o: OpcionesRutaClaude): (req: Request) => Promise<Response> {
  const modulo = o.modulo.trim();
  return async (req: Request) => {
    if (/^whatsapp/i.test(modulo)) return respuesta(404, { error: "No encontrado." });
    if (req.method !== "POST" || !mismoOrigen(req)) return respuesta(403, { error: "Origen no permitido." });
    const correo = (await o.correo(req))?.trim().toLowerCase();
    if (!correo) return respuesta(401, { error: "Tu sesión expiró. Recargá la página para volver a entrar." });
    const secreto = process.env.PORTAL_CLAUDE_SECRET;
    if (!secreto) return respuesta(200, { texto: "Claude todavía no está configurado en este módulo.", tarjetas: [], fuentes: [], bloqueo: "sin_configurar", habilitado: false });
    if (Number(req.headers.get("content-length") ?? "0") > MAX_CUERPO) return respuesta(413, { error: "Pedido muy grande." });
    const cuerpo = await req.text();
    if (cuerpo.length > MAX_CUERPO) return respuesta(413, { error: "Pedido muy grande." });
    let destino: URL;
    try {
      destino = new URL("/api/claude/desde-modulo", process.env.PORTAL_CLAUDE_URL ?? "http://coolify-proxy");
    } catch {
      return respuesta(500, { error: "PORTAL_CLAUDE_URL inválida." });
    }
    const r = await envio(
      destino,
      {
        host: process.env.PORTAL_CLAUDE_HOST ?? "portal.hcmz.online",
        "content-type": "application/json",
        accept: "application/json",
        "x-portal-claude": secreto,
        "x-portal-persona": correo,
        "x-portal-modulo": modulo,
      },
      cuerpo,
    );
    if (!r) return respuesta(502, { texto: "No pude hablar con el portal. Probá de nuevo en un momento.", tarjetas: [], fuentes: [] });
    return new Response(r.cuerpo, { status: r.status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  };
}
