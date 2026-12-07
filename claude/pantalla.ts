/* Herramientas de PANTALLA de Claude (fase 1, 7-dic-2026): el modelo las pide (lib/claude/pantalla.ts del portal) y las
   ejecuta este archivo en el navegador, sobre la página abierta (portal o módulo). Va en el pedazo diferido del panel.

   PROHIBIDO cambiar datos (decisión del usuario). `tocar`, `escribir_en_filtro` y `elegir` rechazan:
     - botones type=submit dentro de un <form> que no sea de búsqueda;
     - textos o aria-label con guardar|eliminar|borrar|enviar|confirmar|aprobar|rechazar|anular|pagar|cerrar sesión|salir|subir|importar;
     - elementos (o contenedores) con data-claude="no";
     - inputs que no sean de búsqueda o filtro, y selects dentro de formularios de datos.
   Excepciones que marca el módulo:
     data-claude="no"  → Claude nunca lo toca (aunque parezca inofensivo).
     data-claude="ok"  → Claude sí puede tocarlo / escribir / elegir (p. ej. un «Enviar búsqueda», un select de filtro
                         dentro de un form, o un campo de filtro sin placeholder reconocible).
   El rechazo vuelve como tool_result con error y el modelo le explica a la persona que eso lo hace ella.
   Nunca se leen valores de campos de contraseña (ni de ningún campo que no sea de búsqueda). */

export const RE_PROHIBIDO = /\b(guardar|guarda|eliminar|elimina|borrar|borra|enviar|envia|confirmar|confirma|aprobar|aprueba|rechazar|rechaza|anular|anula|pagar|paga|cerrar sesion|salir|subir|importar|importa)\b/;
const RE_BUSQUEDA = /busc|filtr|search|find|consulta/;

export const plano = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Lo mínimo de un elemento para decidir si se puede tocar (lógica PURA, probada sin DOM). */
export type Descripcion = {
  /** button | a | input | select | textarea | otro */
  tag: string;
  /** atributo type (input/button) */
  tipo?: string;
  /** texto visible + aria-label + title + value de botones */
  texto: string;
  /** data-claude del elemento o de un contenedor: "no" | "ok" | undefined (el más cercano manda) */
  claude?: string;
  /** está dentro de un <form>; y si ese form es de búsqueda (role=search, action con «busc/search», o solo campos de búsqueda) */
  enForm: boolean;
  formBusqueda: boolean;
  /** para inputs: parece de búsqueda o filtro (type=search, role=searchbox, placeholder/aria/name con «buscar/filtrar») */
  esFiltro?: boolean;
};

export type Accion = "tocar" | "escribir" | "elegir";

/** null = permitido; si no, el motivo (lo que lee el modelo). */
export function motivoProhibido(d: Descripcion, accion: Accion): string | null {
  if (d.claude === "no") return "Este elemento está marcado para que solo lo use la persona (data-claude=\"no\").";
  if (d.claude === "ok") return null;
  const t = plano(d.texto);
  if (RE_PROHIBIDO.test(t)) return `«${d.texto.trim().slice(0, 40)}» cambia datos o la sesión: eso lo tiene que hacer la persona.`;
  if (accion === "tocar") {
    const submit = d.tag === "button" ? (d.tipo ?? "submit") === "submit" : d.tag === "input" && (d.tipo === "submit" || d.tipo === "image");
    if (submit && d.enForm && !d.formBusqueda) return "Ese botón envía un formulario de datos: eso lo tiene que hacer la persona.";
    if (d.tag === "input" || d.tag === "textarea" || d.tag === "select") {
      const casilla = d.tag === "input" && (d.tipo === "checkbox" || d.tipo === "radio");
      if (!(casilla && (!d.enForm || d.formBusqueda)) && !d.esFiltro) return "Ese campo no es de búsqueda ni de filtro: no lo toco.";
    }
    return null;
  }
  if (accion === "escribir") {
    if (d.tag !== "input" && d.tag !== "textarea") return "Ahí no se puede escribir: no es un campo de búsqueda.";
    if (d.tipo === "password") return "Nunca escribo en campos de contraseña.";
    if (!d.esFiltro) return "Ese campo no es de búsqueda ni de filtro: solo la persona escribe datos.";
    return null;
  }
  // elegir
  if (d.tag !== "select") return "Eso no es una lista para elegir (select). Probá con tocar.";
  if (d.enForm && !d.formBusqueda && !d.esFiltro) return "Esa lista es parte de un formulario de datos: la tiene que cambiar la persona.";
  return null;
}

/* ───────── DOM ───────── */

const ids = new Map<string, Element>();
let contador: Record<string, number> = {};
const nuevoId = (pref: string, el: Element) => {
  contador[pref] = (contador[pref] ?? 0) + 1;
  const id = `${pref}${contador[pref]}`;
  ids.set(id, el);
  return id;
};

const PANEL = "[data-cc-panel]";
const recorte = (s: string, n = 60) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

function visible(el: Element, margen = 0): boolean {
  if (el.closest(PANEL)) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const cs = getComputedStyle(el);
  if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
  return r.bottom > -margen && r.top < innerHeight + margen && r.right > 0 && r.left < innerWidth;
}

function textoDe(el: Element): string {
  const h = el as HTMLElement;
  const aria = el.getAttribute("aria-label") ?? "";
  const titulo = el.getAttribute("title") ?? "";
  const valor = el instanceof HTMLInputElement && (el.type === "submit" || el.type === "button") ? el.value : "";
  const interno = el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement ? "" : (h.innerText ?? el.textContent ?? "");
  return [interno, aria, titulo, valor].map((x) => x.trim()).filter(Boolean).join(" · ");
}

/** Texto del <label> del campo (for=id o envolvente), sin el valor. */
function etiquetaDe(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const lab = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : el.closest("label");
  // En un <label> que envuelve, el primer texto es la etiqueta (después puede haber botones o ayudas).
  const t = lab?.querySelector("span, b, strong")?.textContent ?? lab?.textContent ?? "";
  return t.replace(/\s+/g, " ").trim().slice(0, 60);
}

function etiquetaCampo(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  return recorte(el.getAttribute("aria-label") || etiquetaDe(el) || (el as HTMLInputElement).placeholder || el.name || "", 50);
}

function esFiltro(el: Element): boolean {
  if (el instanceof HTMLInputElement) {
    if (el.type === "password" || el.type === "hidden") return false;
    if (el.type === "search" || el.getAttribute("role") === "searchbox") return true;
    if (!["text", "", "search"].includes(el.type)) return false;
    return RE_BUSQUEDA.test(plano(`${el.placeholder} ${el.getAttribute("aria-label") ?? ""} ${el.name} ${el.id} ${etiquetaDe(el)}`)) || !!el.closest("form[role=search], [role=search]");
  }
  if (el instanceof HTMLSelectElement) return !el.form || RE_BUSQUEDA.test(plano(`${el.getAttribute("aria-label") ?? ""} ${el.name} ${el.id} ${etiquetaDe(el)}`));
  return false;
}

function formBusqueda(f: HTMLFormElement | null): boolean {
  if (!f) return false;
  if (f.getAttribute("role") === "search" || f.closest("[role=search]") || RE_BUSQUEDA.test(plano(`${f.getAttribute("action") ?? ""} ${f.getAttribute("aria-label") ?? ""} ${f.name ?? ""}`))) return true;
  // Un form que solo tiene campos de búsqueda/filtro (y botones) también es de búsqueda.
  const campos = Array.from(f.elements).filter((e) => e instanceof HTMLInputElement || e instanceof HTMLSelectElement || e instanceof HTMLTextAreaElement) as Element[];
  const datos = campos.filter((e) => !(e instanceof HTMLInputElement && ["submit", "button", "hidden", "reset", "image"].includes(e.type)));
  return datos.length > 0 && datos.every(esFiltro);
}

export function describir(el: Element): Descripcion {
  const tag = el.tagName.toLowerCase();
  const form = (el as HTMLInputElement).form ?? el.closest("form");
  return {
    tag: ["button", "a", "input", "select", "textarea"].includes(tag) ? tag : el.getAttribute("role") === "button" ? "button" : "otro",
    tipo: el.getAttribute("type")?.toLowerCase() ?? (tag === "button" ? "submit" : undefined),
    texto: textoDe(el),
    claude: el.closest("[data-claude]")?.getAttribute("data-claude") ?? undefined,
    enForm: !!form,
    formBusqueda: formBusqueda(form as HTMLFormElement | null),
    esFiltro: esFiltro(el) || el.closest("[data-claude]")?.getAttribute("data-claude") === "ok",
  };
}

/** Resumen compacto (≤ ~2 KB) para el modelo. */
export function leerPantalla(): string {
  ids.clear();
  contador = {};
  const L: string[] = [];
  L.push(`Página: ${recorte(document.title, 80)} · ruta ${location.pathname}${location.search}`);
  const enc = Array.from(document.querySelectorAll("h1, h2, h3"))
    .filter((e) => visible(e, innerHeight))
    .slice(0, 8)
    .map((e) => recorte(textoDe(e), 50));
  if (enc.length) L.push(`Encabezados: ${enc.join(" · ")}`);

  const controles: string[] = [];
  const sel = "button, a[href], [role=button], [role=tab], [role=link], select, input:not([type=hidden]), textarea";
  for (const el of Array.from(document.querySelectorAll(sel))) {
    if (controles.length >= 36) break;
    if (!visible(el, innerHeight * 0.5)) continue;
    const apagado = (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";
    const d = describir(el);
    const rol = el.getAttribute("role");
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      if (!d.esFiltro && !(el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio"))) continue; // los campos de datos no se listan
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
        if (d.enForm && !d.formBusqueda) continue;
        controles.push(`${nuevoId("c", el)} casilla «${etiquetaCampo(el)}» ${el.checked ? "marcada" : "sin marcar"}`);
        continue;
      }
      controles.push(`${nuevoId("f", el)} búsqueda «${etiquetaCampo(el)}»${el.value ? ` = "${recorte(el.value, 40)}"` : ""}`);
      continue;
    }
    if (el instanceof HTMLSelectElement) {
      const ops = Array.from(el.options).map((o) => recorte(o.text, 24));
      const marca = motivoProhibido(d, "elegir") ? " (solo la persona)" : "";
      controles.push(`${nuevoId("s", el)} lista «${etiquetaCampo(el)}» = ${recorte(el.selectedOptions[0]?.text ?? "", 30)} [${ops.slice(0, 8).join("|")}${ops.length > 8 ? `|…+${ops.length - 8}` : ""}]${marca}`);
      continue;
    }
    const txt = recorte(d.texto, 50);
    if (!txt) continue;
    const marca = motivoProhibido(d, "tocar") ? " (solo la persona)" : "";
    if (rol === "tab") controles.push(`${nuevoId("p", el)} pestaña «${txt}»${el.getAttribute("aria-selected") === "true" ? " (activa)" : ""}`);
    else if (el instanceof HTMLAnchorElement) {
      let destino = "";
      try {
        const u = new URL(el.href);
        destino = u.origin === location.origin ? ` → ${u.pathname}` : " → afuera";
      } catch {}
      controles.push(`${nuevoId("a", el)} enlace «${txt}»${destino}${el.getAttribute("aria-current") ? " (actual)" : ""}${marca}`);
    } else controles.push(`${nuevoId("b", el)} botón «${txt}»${el.getAttribute("aria-pressed") === "true" || el.getAttribute("aria-expanded") === "true" ? " (activo)" : ""}${apagado ? " (desactivado)" : ""}${marca}`);
  }
  if (controles.length) L.push("Controles:", ...controles);

  const tablas = Array.from(document.querySelectorAll("table, [role=table], [role=grid]")).filter((t) => visible(t, innerHeight * 0.5));
  for (const t of tablas.slice(0, 3)) {
    const { columnas, filas } = datosTabla(t);
    const id = nuevoId("t", t);
    const titulo = recorte(t.querySelector("caption")?.textContent ?? t.getAttribute("aria-label") ?? "", 40);
    const pag = paginacion(t);
    L.push(`${id} tabla${titulo ? ` «${titulo}»` : ""}: ${columnas.map((c) => recorte(c, 20)).join(" | ")} · ${filas.length} filas en pantalla${pag ? ` · ${pag}` : ""}`);
    let usadas = 0;
    for (const f of filas.slice(0, 30)) {
      const linea = `  ${f.map((c) => recorte(c, 28)).join(" | ")}`;
      if (L.join("\n").length + linea.length > 1900) break;
      L.push(linea);
      usadas++;
    }
    if (usadas < filas.length) L.push(`  … ${filas.length - usadas} filas más: usá tabla_en_pantalla("${id}")`);
  }
  const salida = L.join("\n");
  return salida.length > 2200 ? `${salida.slice(0, 2190)}…` : salida;
}

function datosTabla(t: Element): { columnas: string[]; filas: string[][] } {
  const celdas = (fila: Element) => Array.from(fila.querySelectorAll(":scope > th, :scope > td, :scope > [role=cell], :scope > [role=columnheader], :scope > [role=gridcell], :scope > [role=rowheader]")).map((c) => ((c as HTMLElement).innerText ?? c.textContent ?? "").replace(/\s+/g, " ").trim());
  const todas = Array.from(t.querySelectorAll("tr, [role=row]")).filter((r) => r.closest("table, [role=table], [role=grid]") === t);
  const cab = t.querySelector("thead tr") ?? todas.find((r) => r.querySelector("th, [role=columnheader]")) ?? null;
  const columnas = cab ? celdas(cab) : [];
  const filas = todas.filter((r) => r !== cab).map(celdas).filter((f) => f.some(Boolean));
  return { columnas, filas };
}

function paginacion(t: Element): string {
  const zona = t.closest("section, article, main, div")?.parentElement ?? document.body;
  const txt = (zona as HTMLElement).innerText ?? "";
  const m = txt.match(/(p[aá]gina\s*\d+\s*de\s*\d+|\d+\s*[–-]\s*\d+\s*de\s*\d[\d,.]*|\d[\d,.]*\s*(?:resultados|registros|filas|en total))/i);
  return m ? recorte(m[0], 40) : "";
}

export function tablaCompleta(id: string): string {
  const t = ids.get(id);
  if (!t || !t.isConnected) throw new Error(`No encuentro la tabla ${id}. Leé la pantalla de nuevo.`);
  const { columnas, filas } = datosTabla(t);
  const lineas = [columnas.join("\t"), ...filas.map((f) => f.join("\t"))];
  let out = "";
  for (const l of lineas) {
    if (out.length + l.length > 7800) {
      out += `\n… (recortado: ${filas.length} filas en total)`;
      break;
    }
    out += (out ? "\n" : "") + l;
  }
  return `${filas.length} filas · columnas separadas por tabulador\n${out}`;
}

/* ───────── ejecutar ───────── */

/** Lo que pone el panel: el muñeco camina hasta el elemento y lo «toca». Sin animación con movimiento reducido. */
export type Animador = { ir: (el: Element) => Promise<void>; tocar: (el: Element) => Promise<void> };
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Resultado = { texto: string; error?: boolean };

function elDe(id: unknown): Element {
  const el = typeof id === "string" ? ids.get(id) : undefined;
  if (!el || !el.isConnected) throw new Error(`No encuentro «${String(id)}» en la página (pudo cambiar). Leé la pantalla de nuevo.`);
  return el;
}

async function llevar(el: Element) {
  const r = el.getBoundingClientRect();
  if (r.top < 70 || r.bottom > innerHeight - 90) {
    el.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" });
    await esperarScroll();
  }
}

function esperarScroll(): Promise<void> {
  return new Promise((ok) => {
    let ultimo = scrollY,
      quieto = 0;
    const t0 = performance.now();
    const paso = () => {
      if (Math.abs(scrollY - ultimo) < 1) quieto++;
      else quieto = 0;
      ultimo = scrollY;
      if (quieto > 4 || performance.now() - t0 > 1500) ok();
      else requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}

const halos = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
/** Halo #D77757 en el elemento (estilos en línea, se restauran solos). */
export function halo(el: Element, ms = 2400) {
  const h = el as HTMLElement;
  const previo = halos.get(h);
  if (previo) clearTimeout(previo);
  else h.dataset.ccHaloPrevio = JSON.stringify({ o: h.style.outline, oo: h.style.outlineOffset, s: h.style.boxShadow, t: h.style.transition });
    // Por dentro del borde (offset negativo): se ve aunque el contenedor recorte (barras con overflow:hidden).
  Object.assign(h.style, { outline: "3px solid #D77757", outlineOffset: "-3px", boxShadow: "inset 0 0 0 999px rgba(215,119,87,.10), 0 0 0 4px rgba(215,119,87,.22)", transition: sinMovimiento() ? "none" : "box-shadow .2s" });
  halos.set(
    h,
    setTimeout(() => {
      halos.delete(h);
      try {
        const p = JSON.parse(h.dataset.ccHaloPrevio ?? "{}") as Record<string, string>;
        Object.assign(h.style, { outline: p.o ?? "", outlineOffset: p.oo ?? "", boxShadow: p.s ?? "", transition: p.t ?? "" });
      } catch {}
      delete h.dataset.ccHaloPrevio;
    }, ms),
  );
}

function ponerValor(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, valor: string) {
  // Setter nativo: así React (inputs controlados) ve el cambio.
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, valor);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Para ir_a: guarda el pedido en curso si la página se recarga (el panel lo retoma al volver). */
export type Reanudar = (ruta: string) => void;

export async function ejecutar(nombre: string, input: Record<string, unknown>, anim: Animador, reanudar?: Reanudar): Promise<Resultado> {
  try {
    switch (nombre) {
      case "leer_pantalla":
        return { texto: leerPantalla() };
      case "tabla_en_pantalla":
        return { texto: tablaCompleta(String(input.id ?? "")) };
      case "desplazar": {
        const hacia = String(input.hacia ?? "");
        if (hacia === "arriba" || hacia === "abajo") {
          scrollBy({ top: (hacia === "abajo" ? 1 : -1) * innerHeight * 0.8, behavior: sinMovimiento() ? "auto" : "smooth" });
          await esperarScroll();
          return { texto: hacia === "abajo" ? "Listo, bajé una pantalla." : "Listo, subí una pantalla." };
        }
        const el = elDe(hacia);
        await anim.ir(el);
        return { texto: `Listo, «${recorte(textoDe(el), 40)}» está a la vista.` };
      }
      case "resaltar": {
        const el = elDe(input.id);
        await llevar(el);
        await anim.ir(el);
        halo(el);
        return { texto: `Resalté «${recorte(textoDe(el), 40)}».` };
      }
      case "tocar": {
        const el = elDe(input.id);
        const no = motivoProhibido(describir(el), "tocar");
        if (no) {
          await llevar(el);
          halo(el);
          return { texto: `No se puede: ${no} Lo resalté para que la persona lo vea.`, error: true };
        }
        if ((el as HTMLButtonElement).disabled) return { texto: "Ese botón está desactivado.", error: true };
        if (el instanceof HTMLAnchorElement) {
          try {
            if (new URL(el.href).origin !== location.origin) return { texto: "Ese enlace sale de esta web: que lo abra la persona.", error: true };
          } catch {}
        }
        const antes = location.href;
        await llevar(el);
        await anim.ir(el);
        await anim.tocar(el);
        halo(el, 900);
        (el as HTMLElement).click();
        await dormir(450);
        return { texto: `Toqué «${recorte(textoDe(el), 40)}».${location.href !== antes ? ` Ahora la ruta es ${location.pathname}${location.search}.` : ""}` };
      }
      case "escribir_en_filtro": {
        const el = elDe(input.id);
        const no = motivoProhibido(describir(el), "escribir");
        if (no) return { texto: `No se puede: ${no}`, error: true };
        await llevar(el);
        await anim.ir(el);
        await anim.tocar(el);
        const campo = el as HTMLInputElement;
        campo.focus({ preventScroll: true });
        ponerValor(campo, String(input.texto ?? "").slice(0, 200));
        halo(el, 1200);
        await dormir(500);
        return { texto: `Escribí «${String(input.texto ?? "").slice(0, 60)}» en «${etiquetaCampo(campo)}».` };
      }
      case "elegir": {
        const el = elDe(input.id);
        const no = motivoProhibido(describir(el), "elegir");
        if (no) return { texto: `No se puede: ${no}`, error: true };
        const s = el as HTMLSelectElement;
        const q = plano(String(input.opcion ?? ""));
        const op = Array.from(s.options).find((o) => plano(o.text) === q || plano(o.value) === q) ?? Array.from(s.options).find((o) => plano(o.text).includes(q));
        if (!op) return { texto: `«${String(input.opcion)}» no está en la lista. Opciones: ${Array.from(s.options).map((o) => o.text.trim()).slice(0, 15).join(", ")}.`, error: true };
        await llevar(el);
        await anim.ir(el);
        await anim.tocar(el);
        ponerValor(s, op.value);
        halo(el, 1200);
        await dormir(450);
        return { texto: `Elegí «${op.text.trim()}» en «${etiquetaCampo(s)}».` };
      }
      case "ir_a": {
        const ruta = String(input.ruta ?? "");
        if (!ruta.startsWith("/") || ruta.startsWith("//") || /^\/\\/.test(ruta)) return { texto: "Solo puedo ir a rutas de esta misma web (empiezan con /).", error: true };
        const u = new URL(ruta, location.href);
        if (u.origin !== location.origin) return { texto: "Esa ruta sale de esta web.", error: true };
        // Si hay un enlace de la página a esa ruta, se toca (navegación del lado del cliente, el panel sigue vivo).
        const enlace = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]")).find((a) => {
          try {
            const x = new URL(a.href);
            return x.origin === location.origin && x.pathname + x.search === u.pathname + u.search && !a.closest(PANEL);
          } catch {
            return false;
          }
        });
        if (enlace) {
          enlace.click();
          for (let i = 0; i < 20 && location.pathname + location.search !== u.pathname + u.search; i++) await dormir(150);
          await dormir(300);
          return { texto: `Listo, estoy en ${location.pathname}${location.search}. Si necesitás ver qué hay, leé la pantalla.` };
        }
        // Sin enlace: el router de Next (App Router lo deja en window.next.router) navega sin recargar y el panel sigue.
        const router = (window as unknown as { next?: { router?: { push?: (u: string) => void } } }).next?.router;
        if (typeof router?.push === "function") {
          router.push(u.pathname + u.search + u.hash);
          for (let i = 0; i < 30 && location.pathname + location.search !== u.pathname + u.search; i++) await dormir(150);
          await dormir(400);
          if (location.pathname + location.search === u.pathname + u.search) return { texto: `Listo, estoy en ${location.pathname}${location.search}. Si necesitás ver qué hay, leé la pantalla.` };
        }
        // Último recurso: recargar. El pedido queda guardado y sigue cuando la persona vuelve a abrir a Claude.
        reanudar?.(u.pathname + u.search + u.hash);
        location.assign(u.pathname + u.search + u.hash);
        await dormir(10_000); // la página se va; el panel retoma al volver
        return { texto: "No se pudo abrir esa ruta.", error: true };
      }
    }
    return { texto: `Herramienta desconocida: ${nombre}.`, error: true };
  } catch (e) {
    return { texto: e instanceof Error ? e.message : "Falló en la página.", error: true };
  }
}
