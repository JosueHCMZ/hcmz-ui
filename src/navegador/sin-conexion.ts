/* Aviso único de «sin conexión». Sin React ni proveedor: sirve en cualquier módulo, también fuera del Shell. */

/** ¿Es un corte de red? Mensajes EXACTOS de Chrome, Firefox y Safari, y el de una respuesta de Next cortada a la mitad.
 *  Exactos a propósito: «Failed to fetch dynamically imported module» es una pestaña vieja, no un corte. */
export function esFalloDeRed(e: unknown): boolean {
  if (!(e instanceof Error)) return false;
  const m = e.message.trim();
  if (e.name === "TypeError") return /^(Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed|network error|fetch failed)$/i.test(m);
  return /^Connection closed\.?$/i.test(m);
}

export const TEXTO_SIN_CONEXION = "Sin conexión. Puede que no se haya guardado: intenta de nuevo.";
const ID = "hcmz-sin-conexion";
let reloj: ReturnType<typeof setTimeout> | undefined;

/** Muestra el aviso abajo al centro durante 6 s. Si ya está, solo reinicia el tiempo (no se apilan). */
export function avisarSinConexion() {
  if (typeof document === "undefined") return;
  let caja = document.getElementById(ID);
  if (!caja) {
    caja = document.createElement("div");
    caja.id = ID;
    caja.setAttribute("role", "alert");
    caja.className =
      "noprint fixed bottom-4 left-1/2 z-[70] w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 rounded-panel border border-borde-sutil bg-tarjeta px-4 py-3 text-ui-lg text-tinta shadow-menu max-[760px]:bottom-[calc(80px+env(safe-area-inset-bottom,0px))]";
    document.body.append(caja);
  }
  caja.textContent = TEXTO_SIN_CONEXION; // después de insertarla: así el lector de pantalla la anuncia
  clearTimeout(reloj);
  reloj = setTimeout(() => document.getElementById(ID)?.remove(), 6000);
}
