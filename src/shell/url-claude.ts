import { URL_PORTAL } from "./BotonPortal";

export type ClaudeModulo = {
  /** Id del módulo como lo conoce el portal (tabla `modulo`). */
  modulo: string;
  /** Sección donde está la persona (p. ej. «Respaldos»); opcional. */
  seccion?: string;
};

/** Módulos donde Claude NO va nunca (pedido del usuario, 6-dic-2026). */
const SIN_CLAUDE = /^whatsapp/i;

/** URL que abre el panel de Claude en el portal con este módulo como `moduloActual` (respaldo sin JS: desde 0.4.0 el
 *  botón abre el panel DENTRO del módulo). null = no se muestra. */
export function urlClaude({ modulo, seccion }: ClaudeModulo, urlPortal: string = URL_PORTAL): string | null {
  const id = modulo.trim();
  if (!id || SIN_CLAUDE.test(id)) return null;
  const sec = seccion?.trim();
  return `${urlPortal}/?claude=${encodeURIComponent(id)}${sec ? `&seccion=${encodeURIComponent(sec)}` : ""}`;
}
