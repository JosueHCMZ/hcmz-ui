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
   24 px (mismo SVG que components/claude/MunecoEstatico.tsx del portal). Navega al portal en la misma pestaña. */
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
        <MunecoClaude />
      </span>
    </a>
  );
}

/** El muñeco de Claude quieto, 16 px de ancho (rejilla 19 × 13). */
function MunecoClaude() {
  return (
    <svg viewBox="-1 -3 19 13" width={16} height={11} shapeRendering="crispEdges" aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <path fill="#7A3A26" d="M-.45 3.55h2.9v2.9h-2.9zM14.55 3.55h2.9v2.9h-2.9zM1.55-.45h13.9v8.9H1.55zM1.55 8h1.9v2.45h-1.9zM3.55 8h1.9v2.45h-1.9zM11.55 8h1.9v2.45h-1.9zM13.55 8h1.9v2.45h-1.9z" />
      <path fill="#D77757" d="M0 4h2v2H0zM15 4h2v2h-2zM2 0h13v8H2zM2 8h1v2H2zM4 8h1v2H4zM12 8h1v2h-1zM14 8h1v2h-1z" />
      <path fill="#EBA184" d="M2.6.4h11.2v.55H2.6zM2.4.6h.55v5H2.4z" />
      <path fill="#B65E42" d="M2 7.35h13V8H2zM14.35 1.2H15v6.4h-.65z" />
      <path fill="#E77F78" opacity=".85" d="M2.8 4.5h1.6v.6H2.8zM12.6 4.5h1.6v.6h-1.6z" />
      <path fill="#282C34" d="M4 2h1v2H4zM12 2h1v2h-1z" />
    </svg>
  );
}
