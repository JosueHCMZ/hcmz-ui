import { AbrirClaude } from "./AbrirClaude";
import { URL_PORTAL } from "./BotonPortal";
import { urlClaude, type ClaudeModulo } from "./url-claude";

export { urlClaude, type ClaudeModulo };

/* «Preguntale a Claude» (handoff Portal Claude §2.5). Escritorio 34×34, borde sutil, radio 9; móvil 44×44 sin borde como
   los otros íconos de la barra. Adentro, el muñeco quieto de 16 px sobre un cuadrado --tinta de 24 px: utilidad
   `muneco-claude` de estilos.css (0 bytes de JS). Desde 0.4.0 abre el panel de Claude DENTRO del módulo (AbrirClaude, que
   baja el panel con import() al tocarlo); el href al portal queda de respaldo sin JS. El módulo tiene que montar la ruta
   POST /api/portal/claude/chat (`@j3ehcmz/ui/claude-servidor`). */
export function BotonClaude({ claude, urlPortal = URL_PORTAL, compacto = false }: { claude: ClaudeModulo; urlPortal?: string; compacto?: boolean }) {
  const href = urlClaude(claude, urlPortal);
  if (!href) return null;
  return (
    <AbrirClaude
      href={href}
      d={{ modulo: claude.modulo.trim(), ...(claude.seccion?.trim() ? { seccion: claude.seccion.trim() } : {}), urlPortal }}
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
    </AbrirClaude>
  );
}
