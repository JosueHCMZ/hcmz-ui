// bun test tests — Claude maneja la página: qué NO puede tocar (lógica pura) y la ruta del módulo que reenvía al portal.
import { afterEach, describe, expect, test } from "bun:test";
import { comoCasilla, motivoNoLlenar, motivoProhibido, valorPara, type CampoForm, type Descripcion } from "../claude/pantalla";
import { mismoOrigen, rutaClaude, usarEnvioDePrueba } from "../claude/servidor";

const d = (x: Partial<Descripcion>): Descripcion => ({ tag: "button", tipo: "button", texto: "", enForm: false, formBusqueda: false, ...x });

describe("motivoProhibido · tocar", () => {
  test("botones de navegación, pestañas y enlaces: sí", () => {
    expect(motivoProhibido(d({ texto: "Respaldos" }), "tocar")).toBeNull();
    expect(motivoProhibido(d({ tag: "a", tipo: undefined, texto: "Ver detalle" }), "tocar")).toBeNull();
    expect(motivoProhibido(d({ texto: "Siguiente página" }), "tocar")).toBeNull();
  });
  test("textos que cambian datos o la sesión: no (con y sin tildes, en el aria-label también)", () => {
    for (const t of ["Guardar", "Eliminar activo", "Borrar", "Enviar", "Confirmar", "Aprobar", "Rechazar", "Anular cheque", "Pagar", "Cerrar sesión", "Salir", "Subir archivo", "Importar Excel", "Envía", "· Guardar cambios"]) {
      expect(motivoProhibido(d({ texto: t }), "tocar")).not.toBeNull();
    }
  });
  test("submit dentro de un form de datos: no; dentro de un form de búsqueda: sí", () => {
    expect(motivoProhibido(d({ tipo: "submit", texto: "Listo", enForm: true }), "tocar")).not.toBeNull();
    expect(motivoProhibido(d({ tipo: undefined, texto: "Listo", enForm: true }), "tocar")).not.toBeNull();
    expect(motivoProhibido(d({ tipo: "submit", texto: "Buscar", enForm: true, formBusqueda: true }), "tocar")).toBeNull();
  });
  test("data-claude: «no» manda siempre; «ok» habilita la excepción", () => {
    expect(motivoProhibido(d({ texto: "Respaldos", claude: "no" }), "tocar")).not.toBeNull();
    expect(motivoProhibido(d({ texto: "Enviar búsqueda", claude: "ok" }), "tocar")).toBeNull();
  });
  test("campos de datos: no; casillas de un filtro: sí", () => {
    expect(motivoProhibido(d({ tag: "input", tipo: "text", texto: "Nombre", enForm: true }), "tocar")).not.toBeNull();
    expect(motivoProhibido(d({ tag: "input", tipo: "checkbox", texto: "Solo activos" }), "tocar")).toBeNull();
    expect(motivoProhibido(d({ tag: "input", tipo: "checkbox", texto: "Pagado", enForm: true }), "tocar")).not.toBeNull();
  });
});

describe("motivoProhibido · escribir y elegir", () => {
  test("solo búsqueda o filtro; nunca contraseñas", () => {
    expect(motivoProhibido(d({ tag: "input", tipo: "search", texto: "", esFiltro: true }), "escribir")).toBeNull();
    expect(motivoProhibido(d({ tag: "input", tipo: "text", texto: "Monto", enForm: true, esFiltro: false }), "escribir")).not.toBeNull();
    expect(motivoProhibido(d({ tag: "input", tipo: "password", texto: "", esFiltro: true }), "escribir")).not.toBeNull();
    expect(motivoProhibido(d({ tag: "button", texto: "Filtros" }), "escribir")).not.toBeNull();
  });
  test("select de filtro sí; select de un formulario de datos no", () => {
    expect(motivoProhibido(d({ tag: "select", tipo: undefined, texto: "" }), "elegir")).toBeNull();
    expect(motivoProhibido(d({ tag: "select", tipo: undefined, texto: "", enForm: true }), "elegir")).not.toBeNull();
    expect(motivoProhibido(d({ tag: "select", tipo: undefined, texto: "", enForm: true, formBusqueda: true }), "elegir")).toBeNull();
  });
});

describe("rutaClaude (servidor del módulo)", () => {
  afterEach(() => {
    usarEnvioDePrueba(null);
    delete process.env.PORTAL_CLAUDE_SECRET;
  });
  const req = (h: Record<string, string>, cuerpo = '{"accion":"modulo"}') => new Request("https://inventario.hcmz.online/api/portal/claude/chat", { method: "POST", headers: { host: "inventario.hcmz.online", ...h }, body: cuerpo });

  test("mismo origen", () => {
    expect(mismoOrigen(req({ origin: "https://inventario.hcmz.online" }))).toBe(true);
    expect(mismoOrigen(req({ origin: "https://malo.example" }))).toBe(false);
    expect(mismoOrigen(req({}))).toBe(false);
  });

  test("otro origen 403, sin persona 401; con todo reenvía al portal con secreto, correo y módulo", async () => {
    process.env.PORTAL_CLAUDE_SECRET = "s3";
    let visto: { destino: URL; headers: Record<string, string>; cuerpo: string } | null = null;
    usarEnvioDePrueba(async (destino, headers, cuerpo) => {
      visto = { destino, headers, cuerpo };
      return { status: 200, cuerpo: '{"ok":1}' };
    });
    const ruta = rutaClaude({ modulo: "inventario", correo: (r) => (r.headers.get("x-quien") ? "Ana@H.gt" : null) });
    expect((await ruta(req({ origin: "https://malo.example", "x-quien": "1" }))).status).toBe(403);
    expect((await ruta(req({ origin: "https://inventario.hcmz.online" }))).status).toBe(401);
    const r = await ruta(req({ origin: "https://inventario.hcmz.online", "x-quien": "1" }));
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('{"ok":1}');
    expect(visto!.destino.href).toBe("http://coolify-proxy/api/claude/desde-modulo");
    expect(visto!.headers.host).toBe("portal.hcmz.online");
    expect(visto!.headers["x-portal-claude"]).toBe("s3");
    expect(visto!.headers["x-portal-persona"]).toBe("ana@h.gt");
    expect(visto!.headers["x-portal-modulo"]).toBe("inventario");
    expect(visto!.cuerpo).toBe('{"accion":"modulo"}');
  });

  test("WhatsApp nunca", async () => {
    const r = await rutaClaude({ modulo: "whatsapp", correo: () => "a@h.gt" })(req({ origin: "https://inventario.hcmz.online" }));
    expect(r.status).toBe(404);
  });
});

describe("formularios · Claude llena, la persona guarda", () => {
  const c = (x: Partial<CampoForm>): CampoForm => ({ tag: "input", tipo: "text", enForm: true, formConBoton: true, bloqueado: false, ...x });
  test("campo de un formulario con botón de guardar: sí", () => {
    expect(motivoNoLlenar(c({}))).toBeNull();
    expect(motivoNoLlenar(c({ tag: "textarea", tipo: undefined }))).toBeNull();
    expect(motivoNoLlenar(c({ tag: "select", tipo: undefined }))).toBeNull();
    expect(motivoNoLlenar(c({ tipo: "checkbox" }))).toBeNull();
  });
  test("campo suelto o form sin botón (puede guardarse solo): no, salvo que el módulo lo marque", () => {
    expect(motivoNoLlenar(c({ enForm: false, formConBoton: false }))).not.toBeNull();
    expect(motivoNoLlenar(c({ formConBoton: false }))).not.toBeNull();
    expect(motivoNoLlenar(c({ enForm: false, formConBoton: false, claude: "llenar" }))).toBeNull();
  });
  test("nunca contraseñas, códigos, tarjetas, archivos, ocultos ni bloqueados; data-claude=no manda", () => {
    expect(motivoNoLlenar(c({ tipo: "password" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ tipo: "password", claude: "llenar" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ autocompletar: "one-time-code" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ autocompletar: "cc-number" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ autocompletar: "new-password" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ tipo: "file" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ tipo: "hidden" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ bloqueado: true }))).not.toBeNull();
    expect(motivoNoLlenar(c({ claude: "no" }))).not.toBeNull();
    expect(motivoNoLlenar(c({ tag: "button" }))).not.toBeNull();
  });
  test("valores: fechas de Guatemala, montos, horas y casillas", () => {
    expect(valorPara("date", "2026-12-07")).toBe("2026-12-07");
    expect(valorPara("date", "7/12/2026")).toBe("2026-12-07");
    expect(valorPara("date", "mañana")).toBeNull();
    expect(valorPara("number", "Q 1,250.50")).toBe("1250.50");
    expect(valorPara("number", "doce")).toBeNull();
    expect(valorPara("time", "8:30")).toBe("08:30");
    expect(valorPara("text", " tal cual ")).toBe(" tal cual ");
    expect(comoCasilla("Sí")).toBe(true);
    expect(comoCasilla("no")).toBe(false);
    expect(comoCasilla("tal vez")).toBeNull();
  });
});
