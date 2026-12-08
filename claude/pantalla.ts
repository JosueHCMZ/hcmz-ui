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

/* ───────── formularios (versión 2 del panel) ─────────
   Claude LLENA, la persona GUARDA. Solo se escribe en campos de un <form> que tiene su botón de guardar a la vista: un
   campo suelto (fuera de un form, o en un form sin botón) suele guardarse solo al cambiar, y eso sería cambiar datos sin
   que nadie confirme. El módulo puede marcar data-claude="llenar" en un contenedor para permitirlo igual, o "no". */

export const VERSION_PANTALLA = 2;

export type CampoForm = {
  /** input | textarea | select */
  tag: string;
  tipo?: string;
  /** data-claude más cercano: "no" | "ok" | "llenar" | undefined */
  claude?: string;
  enForm: boolean;
  /** el form tiene un botón de enviar (la persona es quien lo toca) */
  formConBoton: boolean;
  bloqueado: boolean;
  /** autocomplete del campo (one-time-code, cc-number, current-password…) */
  autocompletar?: string;
};

const TIPOS_NO = ["password", "file", "hidden", "submit", "button", "reset", "image"];

/** null = se puede llenar; si no, el motivo. */
export function motivoNoLlenar(c: CampoForm): string | null {
  if (c.claude === "no") return "Ese campo está marcado para que solo lo use la persona.";
  if (!["input", "textarea", "select"].includes(c.tag)) return "Eso no es un campo de formulario.";
  if (c.tipo === "password" || /password|one-time-code|cc-/.test(c.autocompletar ?? "")) return "Nunca escribo contraseñas, códigos ni datos de tarjeta.";
  if (c.tipo && TIPOS_NO.includes(c.tipo)) return c.tipo === "file" ? "Los archivos los elige la persona." : "Ese campo no se llena.";
  if (c.bloqueado) return "Ese campo está bloqueado (solo lectura).";
  if (c.claude === "ok" || c.claude === "llenar") return null;
  if (!c.enForm || !c.formConBoton) return "Ese campo no está en un formulario con botón de guardar: puede guardarse solo al cambiar, así que lo escribe la persona.";
  return null;
}

const RE_SI = /^(si|sí|true|1|x|marcar|marcada|marcado|on|verdadero)$/;
const RE_NO = /^(no|false|0|desmarcar|sin marcar|off|falso|)$/;
/** «si»/«no» → true/false; otra cosa = null (no se entiende). */
export function comoCasilla(v: string): boolean | null {
  const t = plano(v);
  return RE_SI.test(t) ? true : RE_NO.test(t) ? false : null;
}

/** Deja el valor como lo quiere un input de ese tipo; null = no sirve (y el campo queda como estaba). */
export function valorPara(tipo: string, v: string): string | null {
  const t = v.trim();
  if (tipo === "date") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); // 7/12/2026 = día/mes/año (Guatemala)
    return m ? `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}` : null;
  }
  if (tipo === "number" || tipo === "range") {
    const n = t.replace(/^Q\s*/i, "").replace(/,(?=\d{3}\b)/g, "");
    return /^-?\d+(\.\d+)?$/.test(n) ? n : null;
  }
  if (tipo === "time") return /^\d{1,2}:\d{2}$/.test(t) ? t.padStart(5, "0") : null;
  if (tipo === "month") return /^\d{4}-\d{2}$/.test(t) ? t : null;
  if (tipo === "datetime-local") return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/.test(t) ? t.replace(" ", "T") : null;
  return v;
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
  let t = lab?.querySelector("span, b, strong")?.textContent ?? "";
  if (!t && lab) {
    // Sin las opciones de un <select> ni el texto de botones que vivan dentro del label.
    const copia = lab.cloneNode(true) as Element;
    for (const x of Array.from(copia.querySelectorAll("select, textarea, input, button"))) x.remove();
    t = copia.textContent ?? "";
  }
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

/* ───────── formularios: DOM ───────── */

type Campo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const esCampo = (el: Element): el is Campo => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

function campoForm(el: Element): CampoForm {
  const c = el as Campo;
  const f = c.form ?? el.closest("form");
  const boton = f ? Array.from(f.querySelectorAll("button, input[type=submit], input[type=image]")).some((b) => (b instanceof HTMLButtonElement ? b.type === "submit" : true) && visible(b, innerHeight * 3)) : false;
  return {
    tag: el.tagName.toLowerCase(),
    tipo: el instanceof HTMLInputElement ? el.type : undefined,
    claude: el.closest("[data-claude]")?.getAttribute("data-claude") ?? undefined,
    enForm: !!f,
    formConBoton: boton,
    bloqueado: c.disabled || (c as HTMLInputElement).readOnly === true || el.getAttribute("aria-readonly") === "true",
    autocompletar: el.getAttribute("autocomplete") ?? undefined,
  };
}

/** Los campos de datos a la vista (o cerca), con id k1, k2… y su valor actual. Nunca contraseñas. */
export function leerFormulario(): string {
  for (const k of Array.from(ids.keys())) if (k.startsWith("k")) ids.delete(k);
  contador.k = 0;
  const L: string[] = [];
  let ultimoForm: Element | null = null;
  let n = 0;
  let saltados = 0;
  const radios = new Set<string>();
  for (const el of Array.from(document.querySelectorAll("input, textarea, select"))) {
    if (!esCampo(el) || !visible(el, innerHeight * 2)) continue;
    if (el instanceof HTMLInputElement && TIPOS_NO.includes(el.type)) continue;
    const d = describir(el);
    if (d.esFiltro && !(el.form && !d.formBusqueda)) continue; // buscadores y filtros: van por leer_pantalla
    const no = motivoNoLlenar(campoForm(el));
    if (no) {
      saltados++;
      continue;
    }
    if (n >= 40) break;
    const f = el.form ?? el.closest("form");
    if (f && f !== ultimoForm) {
      ultimoForm = f;
      const titulo = recorte(f.getAttribute("aria-label") ?? f.closest("dialog, [role=dialog], section, article")?.querySelector("h1, h2, h3")?.textContent ?? "", 50);
      L.push(`Formulario${titulo ? ` «${titulo}»` : ""}:`);
    }
    const req = el.required ? " (obligatorio)" : "";
    if (el instanceof HTMLSelectElement) {
      const ops = Array.from(el.options).map((o) => recorte(o.text, 28)).filter(Boolean);
      L.push(`${nuevoId("k", el)} lista «${etiquetaCampo(el)}»${req} = ${recorte(el.selectedOptions[0]?.text ?? "", 30) || "(vacío)"} [${ops.slice(0, 12).join("|")}${ops.length > 12 ? `|…+${ops.length - 12}` : ""}]`);
    } else if (el instanceof HTMLInputElement && el.type === "radio") {
      if (radios.has(el.name)) continue;
      radios.add(el.name);
      const grupo = Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${CSS.escape(el.name)}"]`)).filter((r) => r.form === el.form);
      const titulo = recorte(el.closest("fieldset")?.querySelector("legend")?.textContent ?? el.name, 40);
      L.push(`${nuevoId("k", el)} opción «${titulo}»${req} = ${recorte(etiquetaCampo(grupo.find((r) => r.checked) ?? el), 30) || "(ninguna)"} [${grupo.map((r) => etiquetaCampo(r) || r.value).slice(0, 10).join("|")}]`);
    } else if (el instanceof HTMLInputElement && el.type === "checkbox") {
      L.push(`${nuevoId("k", el)} casilla «${etiquetaCampo(el)}» = ${el.checked ? "si" : "no"}`);
    } else {
      const tipo = el instanceof HTMLTextAreaElement ? "texto largo" : el.type === "text" ? "texto" : el.type === "date" ? "fecha AAAA-MM-DD" : el.type === "number" ? "número" : el.type;
      L.push(`${nuevoId("k", el)} ${tipo} «${etiquetaCampo(el)}»${req}${el.value ? ` = "${recorte(el.value, 60)}"` : " = (vacío)"}`);
    }
    n++;
  }
  if (!n) return saltados ? "Hay campos, pero ninguno que yo pueda llenar: no están en un formulario con botón de guardar, o son solo de la persona." : "No veo ningún formulario abierto en esta página.";
  if (saltados) L.push(`(${saltados} ${saltados === 1 ? "campo queda" : "campos quedan"} solo para la persona)`);
  const salida = L.join("\n");
  return salida.length > 3000 ? `${salida.slice(0, 2990)}…` : salida;
}

/** Escribe un campo. Devuelve el texto de lo que quedó, o lanza con el motivo. */
function llenarCampo(el: Element, valor: string): string {
  const no = motivoNoLlenar(campoForm(el));
  if (no) throw new Error(no);
  if (el instanceof HTMLSelectElement) {
    const q = plano(valor);
    const op = Array.from(el.options).find((o) => plano(o.text) === q || plano(o.value) === q) ?? (q ? Array.from(el.options).find((o) => plano(o.text).includes(q)) : undefined);
    if (!op) throw new Error(`«${recorte(valor, 30)}» no está entre las opciones.`);
    ponerValor(el, op.value);
    return op.text.trim();
  }
  if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
    let objetivo = el;
    let marcar: boolean | null = true;
    if (el.type === "radio") {
      const grupo = Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${CSS.escape(el.name)}"]`)).filter((r) => r.form === el.form);
      const q = plano(valor);
      const r = grupo.find((x) => plano(etiquetaCampo(x)) === q || plano(x.value) === q) ?? grupo.find((x) => q && plano(etiquetaCampo(x)).includes(q));
      if (!r) throw new Error(`«${recorte(valor, 30)}» no está entre las opciones.`);
      objetivo = r;
    } else marcar = comoCasilla(valor);
    if (marcar === null) throw new Error("Para una casilla el valor es «si» o «no».");
    // click() y no .checked: así React y los formularios ven el cambio como si lo hiciera la persona.
    if (objetivo.checked !== marcar) objetivo.click();
    return objetivo.type === "radio" ? etiquetaCampo(objetivo) || objetivo.value : marcar ? "si" : "no";
  }
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const v = valorPara(el instanceof HTMLTextAreaElement ? "textarea" : el.type, valor);
    if (v === null) throw new Error(`«${recorte(valor, 30)}» no sirve para un campo de tipo ${(el as HTMLInputElement).type}.`);
    const max = el.maxLength > 0 ? el.maxLength : el instanceof HTMLTextAreaElement ? 4000 : 500;
    ponerValor(el, v.slice(0, max));
    return recorte(el.value, 40);
  }
  throw new Error("Eso no es un campo de formulario.");
}

/* ───────── portapapeles e imprimir ───────── */

async function copiar(texto: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    return;
  } catch {}
  // Sin permiso (Firefox/Safari piden un toque reciente): el método viejo, con un textarea fuera de la vista.
  const t = document.createElement("textarea");
  t.value = texto;
  t.setAttribute("readonly", "");
  Object.assign(t.style, { position: "fixed", top: "0", left: "-9999px", opacity: "0" });
  document.body.appendChild(t);
  t.select();
  const ok = document.execCommand("copy");
  t.remove();
  if (!ok) throw new Error("El navegador no dejó copiar. Mostrale el texto a la persona para que lo copie ella.");
}

/** Al imprimir la página, el panel de Claude (y su barra) no salen en el papel. */
function sinPanelAlImprimir() {
  if (document.getElementById("cc-imprimir")) return;
  const st = document.createElement("style");
  st.id = "cc-imprimir";
  st.textContent = `@media print { ${PANEL}, [data-cc-barra], [data-cc-caminante] { display: none !important; } }`;
  document.head.appendChild(st);
}

async function imprimirArchivo(id: string): Promise<string> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) throw new Error("Ese id de archivo no es válido.");
  const r = await fetch(`/api/claude/archivo/${id}`, { credentials: "same-origin" }).catch(() => null);
  if (!r || !r.ok) throw new Error("Desde esta página no puedo abrir ese archivo: que la persona lo abra en «Mis archivos» del portal y lo imprima desde ahí.");
  if (!(r.headers.get("content-type") ?? "").includes("pdf")) throw new Error("Solo se imprimen directo los PDF: generalo en PDF, o que la persona lo descargue y lo imprima desde su programa.");
  const url = URL.createObjectURL(await r.blob());
  document.getElementById("cc-marco-imprimir")?.remove();
  const marco = document.createElement("iframe");
  marco.id = "cc-marco-imprimir";
  Object.assign(marco.style, { position: "fixed", right: "0", bottom: "0", width: "1px", height: "1px", border: "0", opacity: "0" });
  marco.src = url;
  await new Promise<void>((ok, mal) => {
    marco.onload = () => ok();
    marco.onerror = () => mal(new Error("No se pudo abrir el PDF para imprimir."));
    document.body.appendChild(marco);
    setTimeout(ok, 4000);
  });
  await dormir(400); // el visor de PDF termina de montar
  marco.contentWindow?.focus();
  marco.contentWindow?.print();
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
  return "Abrí el diálogo de imprimir con el PDF. La persona elige la impresora y confirma.";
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
      case "copiar_al_portapapeles": {
        const texto = String(input.texto ?? "").slice(0, 50_000);
        if (!texto.trim()) return { texto: "No hay nada que copiar.", error: true };
        await copiar(texto);
        return { texto: `Copiado al portapapeles (${texto.length} caracteres). La persona ya puede pegarlo.` };
      }
      case "imprimir": {
        const archivo = String(input.archivo ?? "").trim();
        if (archivo) return { texto: await imprimirArchivo(archivo) };
        sinPanelAlImprimir();
        // Fuera de este turno: print() frena la página mientras el diálogo está abierto y la respuesta tiene que salir.
        setTimeout(() => window.print(), 250);
        return { texto: "Abrí el diálogo de imprimir de esta página. La persona elige la impresora y confirma." };
      }
      case "leer_formulario":
        return { texto: leerFormulario() };
      case "llenar_formulario": {
        const campos = Array.isArray(input.campos) ? (input.campos as { id?: unknown; valor?: unknown }[]).slice(0, 40) : [];
        if (!campos.length) return { texto: "Faltan los campos: [{id, valor}].", error: true };
        const bien: string[] = [];
        const mal: string[] = [];
        const puestos: { el: Element; valor: string; linea: string }[] = [];
        let primero = true;
        for (const c of campos) {
          try {
            const el = elDe(c.id);
            if (!String(c.id).startsWith("k")) throw new Error("Ese id no es de un campo de formulario: usá los de leer_formulario.");
            const no = motivoNoLlenar(campoForm(el));
            if (no) throw new Error(no);
            if (primero) {
              await llevar(el);
              await anim.ir(el);
              await anim.tocar(el);
              primero = false;
            }
            const quedo = llenarCampo(el, String(c.valor ?? ""));
            halo(el, 6000);
            const radio = el instanceof HTMLInputElement && el.type === "radio";
            const linea = `«${radio ? recorte(el.closest("fieldset")?.querySelector("legend")?.textContent ?? el.name, 40) : etiquetaCampo(el as Campo)}» = ${quedo}`;
            bien.push(linea);
            if (!(el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio"))) puestos.push({ el, valor: (el as HTMLInputElement).value, linea });
            await dormir(140);
          } catch (e) {
            mal.push(`${String(c.id)}: ${e instanceof Error ? e.message : "no se pudo"}`);
          }
        }
        // Comprobar al final: si la página redibujó y un campo ya no tiene lo escrito (o desapareció), se dice; nunca «llené» de más.
        await dormir(250);
        for (const x of puestos) {
          if (x.el.isConnected && (x.el as HTMLInputElement).value === x.valor) continue;
          const i = bien.indexOf(x.linea);
          if (i >= 0) bien.splice(i, 1);
          mal.push(`${x.linea.split(" = ")[0]}: lo escribí pero la página no lo conservó; que lo ponga la persona`);
        }
        const partes = [bien.length ? `Llené ${bien.length}: ${bien.join("; ")}.` : "", mal.length ? `No llené ${mal.length}: ${mal.join(" · ")}` : "", bien.length ? "NO guardé nada: la persona revisa y toca Guardar." : ""].filter(Boolean);
        return { texto: partes.join(" "), ...(bien.length ? {} : { error: true }) };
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
