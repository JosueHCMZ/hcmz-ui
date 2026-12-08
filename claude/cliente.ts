/* Cliente del panel embebido: habla SOLO con el propio módulo (POST /api/portal/claude/chat, sin CORS); el servidor del
   módulo reenvía al portal por dentro (claude/servidor.ts). Nunca tira: un fallo vuelve como texto humano.
   Tipos = los de lib/claude/tipos.ts del portal (copiados: el paquete no depende del portal). */

import { VERSION_PANTALLA } from "./pantalla";

export type EstadoTarjeta = "pendiente" | "hecha" | "cancelada" | "deshecha";
export type TarjetaClaude = { id: string; clase: string; datos: Record<string, unknown>; estado: EstadoTarjeta };
export type PendienteCliente = { id: string; nombre: string; input: unknown };
export type Bloqueo = "tope_mensual" | "tope_diario" | "rate_limit" | "sin_configurar";
/** Archivo que generó Claude (vive en el portal): el panel lo dibuja como tarjeta de descarga. */
export type ArchivoCorto = { id: string; nombre: string; formato?: string; bytes?: number };
export type RespuestaClaude = {
  texto: string;
  archivos?: ArchivoCorto[];
  tarjetas: TarjetaClaude[];
  fuentes: string[];
  abrir?: { modulo: string; nombre: string; seccion?: string };
  bloqueo?: Bloqueo;
  via?: string;
  pendiente_cliente?: PendienteCliente[];
  continuar?: string;
};
export type RespuestaTarjeta = { ok: true; tarjeta: TarjetaClaude; aviso?: string } | { ok: false; error: string };
export type MensajeApi = { rol: "user" | "assistant"; texto: string };
export type PedidoChat = { mensajes: MensajeApi[]; atajo?: string | null; continuar?: string; resultados?: { id: string; texto: string; error?: boolean }[] };
export type InfoModulo = {
  habilitado: boolean;
  contexto: { id: string; nombre: string; host: string; nivel: string; aviso: string | null } | null;
  /** huella de la persona (para guardar la conversación en este navegador) */
  persona: string;
  nombre: string;
  papel: "informatica" | "jefatura" | "persona";
  tono: "normal" | "relajo";
  aviso?: string;
};

export const RUTA = "/api/portal/claude/chat";
const ERROR_RED = "No pude hablar con el portal. Revisá la conexión y probá de nuevo.";
const ERROR_LENTO = "Se tardó demasiado y lo corté. Probá de nuevo; si era algo largo, pedímelo por partes.";
/** El portal corta el pedido a los 65 s (95 s con archivos): si a los 135 s no llegó nada, algo en el camino se colgó. */
const ESPERA_MS = 135_000;
const esLento = (e: unknown) => e instanceof DOMException && e.name === "TimeoutError";

async function post<T>(cuerpo: unknown): Promise<{ status: number; datos: T | null }> {
  const r = await fetch(RUTA, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo), cache: "no-store", signal: AbortSignal.timeout(ESPERA_MS) });
  return { status: r.status, datos: (await r.json().catch(() => null)) as T | null };
}

export async function info(): Promise<InfoModulo | null> {
  if (mockActivo()) return { habilitado: true, contexto: { id: "monitor", nombre: "Monitor", host: location.host, nivel: "Editar", aviso: null }, persona: "mock", nombre: "Josué", papel: "informatica", tono: "relajo" };
  try {
    const { datos } = await post<InfoModulo>({ accion: "modulo" });
    return datos && typeof datos.habilitado === "boolean" ? datos : null;
  } catch {
    return null;
  }
}

export async function preguntar(p: PedidoChat): Promise<RespuestaClaude> {
  if (mockActivo()) return mock(p);
  try {
    const { status, datos } = await post<RespuestaClaude & { error?: string }>({ accion: "chat", ruta: "panel", pantalla: VERSION_PANTALLA, archivos: true, ...p });
    if (datos && typeof datos.texto === "string") return { ...datos, tarjetas: datos.tarjetas ?? [], fuentes: datos.fuentes ?? [] };
    if (status === 401) return { texto: "Tu sesión expiró. Recargá la página para volver a entrar.", tarjetas: [], fuentes: [] };
    return { texto: datos?.error ?? "No pude contestar ahora. Probá de nuevo en un momento.", tarjetas: [], fuentes: [] };
  } catch (e) {
    return { texto: esLento(e) ? ERROR_LENTO : ERROR_RED, tarjetas: [], fuentes: [] };
  }
}

export async function accionTarjeta(accion: "confirmar" | "cancelar" | "deshacer", tarjetaId: string): Promise<RespuestaTarjeta> {
  if (mockActivo()) return { ok: true, tarjeta: { id: tarjetaId, clase: "recordatorio", datos: { texto: "Revisar", fecha: "2026-12-08", hora: "08:00" }, estado: accion === "confirmar" ? "hecha" : accion === "cancelar" ? "cancelada" : "deshecha" } };
  try {
    const { datos } = await post<RespuestaTarjeta>({ accion, tarjetaId });
    return datos ?? { ok: false, error: "No se pudo. Probá de nuevo." };
  } catch {
    return { ok: false, error: ERROR_RED };
  }
}

/* ── Solo en desarrollo: localStorage «hcmz-claude-mock» = 1 (como el portal). Pide acciones de pantalla para probar la
   animación sin gastar: «resaltá …», «tocá …», «buscá …», «guardá» (para ver el rechazo). En producción se descarta. ── */
function mockActivo(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  try {
    return localStorage.getItem("hcmz-claude-mock") === "1";
  } catch {
    return false;
  }
}

function buscarId(resumen: string, palabra: string, prefijos = "bacfpst"): string | null {
  const re = new RegExp(`^\\s*([${prefijos}]\\d+) [^\\n]*${palabra}`, "im");
  return resumen.match(re)?.[1] ?? null;
}

async function mock(p: PedidoChat): Promise<RespuestaClaude> {
  if (process.env.NODE_ENV === "production") return { texto: "", tarjetas: [], fuentes: [] };
  await new Promise((r) => setTimeout(r, 500));
  const t = (p.mensajes[p.mensajes.length - 1]?.texto ?? "").toLowerCase();
  const paso = p.continuar ? Number(p.continuar.split(":")[1]) : 0;
  const leido = p.resultados?.[0]?.texto ?? "";
  const objetivo = t.replace(/^(resalt[aá]|toc[aá]|busc[aá]|guard[aá])\s*/, "").trim().split(/\s+/)[0] ?? "";
  if (/^(resalt|toc|busc|guard)/.test(t)) {
    if (paso === 0) return { texto: "", tarjetas: [], fuentes: [], pendiente_cliente: [{ id: "m1", nombre: "leer_pantalla", input: {} }], continuar: "mock:1" };
    if (paso === 1) {
      if (/^busc/.test(t)) {
        const id = buscarId(leido, "", "f");
        return id ? { texto: "", tarjetas: [], fuentes: [], pendiente_cliente: [{ id: "m2", nombre: "escribir_en_filtro", input: { id, texto: objetivo } }], continuar: "mock:2" } : { texto: "No veo un buscador en esta página.", tarjetas: [], fuentes: [] };
      }
      const id = /^guard/.test(t) ? buscarId(leido, "guardar") ?? buscarId(leido, "nuevo") : buscarId(leido, objetivo);
      if (!id) return { texto: `No encontré «${objetivo}» en la pantalla.`, tarjetas: [], fuentes: [] };
      return { texto: "", tarjetas: [], fuentes: [], pendiente_cliente: [{ id: "m2", nombre: /^resalt/.test(t) ? "resaltar" : "tocar", input: { id } }], continuar: "mock:2" };
    }
    const r = p.resultados?.[0];
    if (r?.error) return { texto: `Púchica, eso no lo puedo hacer yo: ${r.texto.replace(/^No se puede:\s*/, "")}`, tarjetas: [], fuentes: [] };
    return { texto: `Listo. ${r?.texto ?? ""}`, tarjetas: [], fuentes: ["En pantalla"] };
  }
  if (/recorda/.test(t)) return { texto: "¿Te lo agendo así?", tarjetas: [{ id: `mock-${Date.now()}`, clase: "recordatorio", estado: "pendiente", datos: { texto: "Revisar los respaldos de anoche", fecha: "2026-12-08", hora: "08:00", moduloNombre: "Monitor" } }], fuentes: [] };
  return { texto: "Qué onda. Los respaldos de anoche terminaron bien: 14 de 14, el último a las 02:41.", tarjetas: [], fuentes: ["Monitor · datos de hoy 07:12"] };
}
