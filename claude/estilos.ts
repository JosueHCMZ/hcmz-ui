import { CSS_MASCOTA } from "./mascota-css";

/* Estilos del panel embebido de Claude (mismo diseño que el panel del portal, components/claude/Panel.tsx). Van en un
   <style> que se inyecta desde el pedazo diferido: el CSS inicial del módulo NO crece (Tailwind no ve esta carpeta; solo
   escanea src/). Usa los tokens de tokens.css / estilos.css (var(--piedra-tarjeta), var(--tinta)…), así respeta el tema
   claro/oscuro del módulo. Las fuentes son las de next/font del módulo (--font-sora, --font-plex-sans, --font-plex-mono). */

const SORA = "var(--font-sora), system-ui, sans-serif";
const PLEX = "var(--font-plex-sans), system-ui, sans-serif";
const MONO = "var(--font-plex-mono), ui-monospace, monospace";

export const CSS_PANEL = `
.ccp{position:fixed;bottom:16px;right:16px;z-index:80;display:flex;flex-direction:column;overflow:hidden;width:412px;max-width:calc(100vw - 32px);max-height:min(680px,calc(100dvh - var(--cc-arriba,120px) - 16px));transform-origin:bottom right;border-radius:16px;border:1px solid var(--borde-sutil);background:var(--piedra-tarjeta);color:var(--tinta);font-family:${PLEX};box-shadow:var(--sombra-dialogo);-webkit-font-smoothing:antialiased}
.ccp[hidden]{display:none}
.ccp *,.ccp *::before,.ccp *::after{box-sizing:border-box}
.ccp button{font:inherit;color:inherit}
.ccp-cab{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--piedra-divisor);padding:12px 12px 12px 16px}
.ccp-av{display:flex;flex:none;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;background:var(--tinta)}
.ccp-av-s{width:28px;height:28px;border-radius:8px}
.ccp-tit{display:flex;min-width:0;flex:1;flex-direction:column;gap:1px}
.ccp-nom{font-family:${SORA};font-size:15px;font-weight:500;letter-spacing:-.01em}
.ccp-sub{font-size:12.5px;line-height:1.4;color:var(--tinta-3)}
.ccp-x{display:flex;flex:none;align-items:center;justify-content:center;width:44px;height:44px;border:0;border-radius:9px;background:transparent;color:var(--tinta-2);cursor:pointer}
.ccp-x:hover{background:var(--piedra-hundida)}
.ccp-ruta{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-bottom:1px solid var(--piedra-divisor);padding:8px 16px;font-family:${MONO};font-size:12px;color:var(--tinta-3)}
.ccp-cuerpo{display:flex;min-height:0;flex:1 1 auto;flex-direction:column;gap:14px;overflow-y:auto;padding:18px 16px}
.ccp-intro{font-size:14px;line-height:1.6;color:var(--tinta-2);text-wrap:pretty;margin:0}
.ccp-eti{margin-top:6px;font-family:${MONO};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--tinta-3)}
.ccp-sug{display:flex;min-height:44px;align-items:center;gap:10px;border:1px solid var(--borde-sutil);border-radius:9px;background:var(--piedra-tarjeta);padding:8px 12px;text-align:left;font-size:13.5px;cursor:pointer}
.ccp-sug:hover,.ccp-pil:hover{background:var(--piedra-sutil)}
.ccp-sug span{flex:1}
.ccp-yo{max-width:85%;align-self:flex-end;border-radius:12px;background:var(--piedra-hundida);padding:9px 13px;font-size:14px;line-height:1.55;text-wrap:pretty}
.ccp-el{display:flex;flex-direction:column;gap:10px}
.ccp-fila{display:flex;align-items:flex-start;gap:10px}
.ccp-txt{display:flex;min-width:0;flex:1;flex-direction:column;align-items:flex-start;gap:7px;padding-top:3px}
.ccp-msj{white-space:pre-wrap;font-size:14px;line-height:1.6;text-wrap:pretty}
.ccp-fuente{display:inline-flex;align-items:center;gap:6px;border-radius:7px;background:var(--piedra-hundida);padding:3px 8px;font-size:12px;line-height:1.5;color:var(--tinta-2)}
.ccp-bloq{display:flex;width:100%;flex-direction:column;gap:4px;border-radius:12px;background:var(--sindatos-bg);padding:10px 12px}
.ccp-bloq b{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--sindatos-tinta)}
.ccp-bloq span{font-size:13.5px;line-height:1.55;color:var(--tinta-2)}
.ccp-pensando{padding-top:3px;font-size:14px;line-height:1.6;color:var(--tinta-3)}
.ccp-pils{display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid var(--piedra-divisor);padding:12px 16px 0}
.ccp-pil{display:inline-flex;min-height:40px;max-width:100%;align-items:center;justify-content:center;border:1px solid var(--borde-sutil);border-radius:12px;background:var(--piedra-tarjeta);padding:8px 14px;text-align:center;font-size:13px;line-height:1.45;cursor:pointer}
.ccp-form{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--piedra-divisor);padding:12px 16px 14px;margin:0}
.ccp-ent{display:flex;gap:8px}
.ccp-in{height:44px;min-width:0;flex:1;border:1px solid var(--borde-sutil);border-radius:9px;background:var(--piedra-pagina);padding:0 12px;font:inherit;font-size:14px;color:var(--tinta);outline:none}
.ccp-in:focus{border-color:var(--borde-fuerte)}
.ccp-in::placeholder{color:var(--tinta-3)}
.ccp-mic{display:flex;flex:none;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--borde-sutil);border-radius:9px;background:var(--piedra-tarjeta);cursor:pointer}
.ccp-mic[aria-pressed=true],.ccp-in.escucha{border-color:var(--tinta)}
.ccp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;border-radius:9px;cursor:pointer;font-size:13px}
.ccp-btn:disabled{cursor:default;opacity:.6}
.ccp-pri{border:0;background:var(--tinta);color:var(--sobre-tinta)!important;font-weight:600}
.ccp-sec{border:1px solid var(--borde-fuerte);background:var(--control-bg);color:var(--tinta-2)!important}
.ccp-env{height:44px;padding:0 16px;font-size:13.5px}
.ccp-pie{display:flex;align-items:center;gap:12px;font-size:12px;color:var(--tinta-3)}
.ccp-pie span{flex:1}
.ccp-cero{min-height:24px;flex:none;border:0;background:transparent;font-size:12px;color:var(--tinta-2)!important;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ccp-arch{display:flex;align-items:center;gap:10px;margin-left:38px;border:1px solid var(--borde-sutil);border-radius:12px;background:var(--piedra-tarjeta);padding:10px 12px;color:var(--tinta);text-decoration:none}
.ccp-arch:hover{background:var(--piedra-sutil)}
.ccp-arch:focus-visible{outline:2px solid #D77757;outline-offset:2px}
.ccp-arch-n{display:flex;min-width:0;flex:1;flex-direction:column;gap:1px}
.ccp-arch-n b{font-weight:500;font-size:13.5px;line-height:1.4;overflow-wrap:anywhere}
.ccp-arch-n small{font-size:12px;line-height:1.4;color:var(--tinta-3)}
.ccp-tj{overflow:hidden;border:1px solid var(--borde-sutil);border-radius:12px;background:var(--piedra-tarjeta);margin-left:38px}
.ccp-tj-eti{padding:12px 14px 2px;font-family:${MONO};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--tinta-3)}
.ccp-tj-tit{padding:0 14px 10px;font-family:${SORA};font-size:16px;line-height:1.4;letter-spacing:-.01em;text-wrap:pretty}
.ccp-tj-f{display:flex;justify-content:space-between;gap:14px;border-top:1px solid var(--piedra-divisor);padding:8px 14px;font-size:13px;line-height:1.5}
.ccp-tj-f>span:first-child{flex:none;color:var(--tinta-3)}
.ccp-tj-f>span:last-child{min-width:0;text-align:right;overflow-wrap:anywhere}
.ccp-mono{font-family:${MONO}}
.ccp-tj-pie{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px solid var(--piedra-divisor);background:var(--piedra-sutil);padding:11px 14px}
.ccp-tj-pie .ccp-btn{height:36px;padding:0 14px}
.ccp-hecho{display:inline-flex;height:24px;align-items:center;gap:6px;border-radius:7px;background:var(--aldia-bg);padding:0 8px;font-size:12.5px;font-weight:500;color:var(--aldia-tinta)}
.ccp-nota{font-family:${MONO};font-size:12px;color:var(--tinta-3)}
.ccp-err{width:100%;font-size:12.5px;color:var(--fallo-tinta)}
.ccp-toast{position:fixed;bottom:20px;left:20px;z-index:90;display:flex;width:max-content;min-width:280px;max-width:460px;align-items:center;gap:14px;border-radius:12px;background:var(--tinta);padding:10px 10px 10px 16px;font-family:${PLEX};font-size:13.5px;color:var(--sobre-tinta);box-shadow:var(--sombra-menu)}
.ccp-toast span{flex:1;padding:2px 0}
.ccp-toast button{height:30px;flex:none;border:0;border-radius:7px;background:var(--piedra-tarjeta);padding:0 12px;font:inherit;font-size:13px;font-weight:600;color:var(--tinta);cursor:pointer}
.ccp-barra{position:fixed;left:50%;bottom:20px;z-index:95;display:flex;align-items:center;gap:12px;transform:translateX(-50%);border-radius:999px;background:var(--tinta);padding:6px 6px 6px 8px;font-family:${PLEX};font-size:13.5px;color:var(--sobre-tinta);box-shadow:var(--sombra-menu);white-space:nowrap}
.ccp-barra button{height:32px;border:0;border-radius:999px;background:var(--piedra-tarjeta);padding:0 14px;font:inherit;font-size:13px;font-weight:600;color:var(--tinta);cursor:pointer}
.ccp-barra i{display:flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:999px;background:var(--piedra-tarjeta)}
@media (max-width:620px){
.ccp{inset:0;max-height:none;width:100%;max-width:none;border-radius:0;border:0}
.ccp-cuerpo{flex:1}
.ccp-form{padding-bottom:max(14px,env(safe-area-inset-bottom))}
.ccp-env{padding:0 14px}
.ccp-toast{left:12px;right:12px;bottom:calc(96px + env(safe-area-inset-bottom));width:auto;min-width:0;max-width:none}
.ccp-barra{bottom:calc(16px + env(safe-area-inset-bottom))}
}
`;

let hecho = false;
/** Una sola vez por página: keyframes del muñeco + estilos del panel. */
export function inyectarEstilos() {
  if (hecho || typeof document === "undefined") return;
  hecho = true;
  const s = document.createElement("style");
  s.id = "cc-estilos";
  s.textContent = CSS_MASCOTA + CSS_PANEL;
  document.head.appendChild(s);
}
