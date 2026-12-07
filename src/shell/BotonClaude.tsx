import { URL_PORTAL } from "./BotonPortal";

export type ClaudeModulo = {
  /** Id del módulo como lo conoce el portal (tabla `modulo`). */
  modulo: string;
  /** Sección donde está la persona (p. ej. «Respaldos»); opcional. */
  seccion?: string;
};

/** Módulos donde Claude NO va nunca (pedido del usuario, 6-dic-2026). */
const SIN_CLAUDE = /^whatsapp/i;

/** URL que abre el panel de Claude en el portal con este módulo como `moduloActual`. null = no se muestra. */
export function urlClaude({ modulo, seccion }: ClaudeModulo, urlPortal: string = URL_PORTAL): string | null {
  const id = modulo.trim();
  if (!id || SIN_CLAUDE.test(id)) return null;
  const sec = seccion?.trim();
  return `${urlPortal}/?claude=${encodeURIComponent(id)}${sec ? `&seccion=${encodeURIComponent(sec)}` : ""}`;
}

/* «Preguntale a Claude» (handoff Portal Claude §2.5): un <a> sin JS. Escritorio 34×34, borde sutil, radio 9; móvil
   44×44 sin borde como los otros íconos de la barra. Adentro, el muñeco quieto de 16 px sobre un cuadrado --tinta de
   24 px: utilidad `muneco-claude` de estilos.css (SVG de MunecoEstatico.tsx del portal como data URI, 0 bytes de JS). Navega al portal en la misma pestaña. */
export function BotonClaude({ claude, urlPortal = URL_PORTAL, compacto = false }: { claude: ClaudeModulo; urlPortal?: string; compacto?: boolean }) {
  const href = urlClaude(claude, urlPortal);
  if (!href) return null;
  return (
    <a
      href={href}
      aria-label="Preguntale a Claude"
      title="Preguntale a Claude"
      className={
        compacto
          ? "inline-flex size-11 flex-none items-center justify-center rounded-[9px]"
          : "inline-flex size-[34px] flex-none items-center justify-center rounded-[9px] border border-borde-sutil bg-tarjeta hover:bg-sutil"
      }
    >
      <span className="flex size-6 items-center justify-center rounded-[6px] bg-tinta">
        <span aria-hidden="true" className="muneco-claude" />
      </span>
    </a>
  );
}
