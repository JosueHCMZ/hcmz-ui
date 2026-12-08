"use client";

import type { TarjetaClaude } from "./cliente";

/* Tarjeta de confirmación (handoff §2.3), igual que components/claude/Tarjeta.tsx del portal (la lógica se copia tal
   cual; las clases son ccp-* de estilos.ts). Lo que cambia algo SOLO pasa al confirmar. */

type Fila = { k: string; v: string; mono?: boolean };
type Vista = { etiqueta: string; titulo: string; filas: Fila[]; ok: string; hecho: string };

const NIVEL: Record<string, string> = { ver: "Ver", editar: "Editar", quitar: "Sin acceso" };
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const lista = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : str((x as { nombre?: unknown })?.nombre))).filter(Boolean) : []);
const fecha = (f: string) => (/^\d{4}-\d{2}-\d{2}$/.test(f) ? `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}` : f);
const conFila = (k: string, v: string, mono = false): Fila[] => (v ? [{ k, v, mono }] : []);

export function vistaTarjeta(t: TarjetaClaude): Vista {
  const d = t.datos;
  switch (t.clase) {
    default:
      return { etiqueta: "Confirmar", titulo: str(d.titulo) || str(d.texto) || "Cambio", filas: [], ok: "Confirmar", hecho: "Hecho" };
    case "modulo_cambio": {
      // Cambio en un módulo (herramienta «cambio»): lo que va a pasar y los datos reales que se mandan.
      const campos = Array.isArray(d.campos) ? (d.campos as { k?: unknown; v?: unknown }[]).slice(0, 8).map((c) => ({ k: str(c.k), v: str(c.v) })) : [];
      return { etiqueta: `Cambio en ${str(d.moduloNombre)}`, titulo: str(d.queSeHara) || str(d.descripcion), filas: [...campos.filter((c) => c.k), ...conFila("Lo hace", str(d.moduloNombre))], ok: "Confirmar", hecho: "Hecho" };
    }
    case "escaneo":
      return {
        etiqueta: "Escanear para Claude",
        titulo: str(d.nombre) || "Escaneo",
        filas: [{ k: "Escáner", v: str(d.escanerNombre) }, ...conFila("En", str(d.equipo)), { k: "Hojas", v: `${d.caras === "doble" ? "Doble cara" : "Una cara"} · ${d.color ? "color" : "gris"}` }, { k: "Antes", v: "Poné las hojas en la bandeja" }, { k: "Queda", v: "Un PDF en tus archivos; avisame cuando termine" }],
        ok: "Escanear",
        hecho: "Pedido al escáner",
      };
    case "compartir": {
      const quienes = [...lista(d.nombres), ...lista(d.areas).map((a) => `todo ${a}`)];
      return { etiqueta: "Mandar por Compartir", titulo: str(d.nombre), filas: [{ k: "Para", v: quienes.join(", ") }, { k: "Disponible", v: str(d.duracionTexto) || "3 días" }, ...conFila("Nota", str(d.mensaje))], ok: "Mandar", hecho: "Enviado" };
    }
    case "correo": {
      const adj = d.adjunto && typeof d.adjunto === "object" ? str((d.adjunto as { nombre?: unknown }).nombre) : "";
      const texto = str(d.cuerpo).replace(/\s+/g, " ");
      return {
        etiqueta: "Borrador de correo",
        titulo: str(d.asunto),
        filas: [{ k: "Para", v: lista(d.paraNombres).join(", ") }, ...conFila("Copia", lista(d.ccNombres).join(", ")), { k: "Texto", v: texto.length > 180 ? `${texto.slice(0, 179)}…` : texto }, ...conFila("Adjunto", adj), { k: "Pasa", v: "Queda en Borradores de Correo; lo enviás vos" }],
        ok: "Crear borrador",
        hecho: "Borrador creado",
      };
    }
    case "acceso": {
      const quitar = d.nivel === "quitar";
      return {
        etiqueta: quitar ? "Quitar acceso" : "Dar acceso",
        titulo: `${str(d.personaNombre)} · ${str(d.moduloNombre)}`,
        filas: [{ k: "Ahora", v: d.antes ? NIVEL[str(d.antes)] ?? str(d.antes) : "Sin acceso" }, { k: "Queda", v: NIVEL[str(d.nivel)] ?? str(d.nivel) }],
        ok: quitar ? "Quitar acceso" : `Dar ${NIVEL[str(d.nivel)] ?? "acceso"}`,
        hecho: "Hecho",
      };
    }
    case "grupo": {
      const ps = lista(d.personas);
      const quitar = d.nivel === "quitar";
      return {
        etiqueta: "Acceso para un grupo",
        titulo: `${str(d.area)} · ${str(d.moduloNombre)}`,
        filas: [{ k: "Nivel", v: NIVEL[str(d.nivel)] ?? str(d.nivel) }, { k: "Personas", v: String(ps.length), mono: true }, ...conFila("Quiénes", ps.join(", ")), ...conFila("Quedan fuera", lista(d.excluidas).join(", "))],
        ok: `${quitar ? "Quitar a" : `Dar ${NIVEL[str(d.nivel)] ?? "acceso"} a`} ${ps.length}`,
        hecho: "Hecho",
      };
    }
    case "solicitud":
      return {
        etiqueta: "Solicitud de acceso",
        titulo: str(d.moduloNombre),
        filas: [{ k: "Nivel", v: NIVEL[str(d.nivel)] ?? str(d.nivel) }, { k: "Para qué", v: str(d.motivo) || "—" }, ...conFila("La aprueba", str(d.jefatura)), { k: "Después", v: "Informática lo habilita" }],
        ok: d.jefatura ? `Enviar a ${str(d.jefatura)}` : "Enviar solicitud",
        hecho: "Enviada",
      };
    case "decision": {
      const aprobar = d.decision !== "rechazar";
      return {
        etiqueta: aprobar ? "Aprobar pedido" : "Rechazar pedido",
        titulo: `${str(d.quien)} · ${lista(d.modulos).join(", ")}`,
        filas: [{ k: "Para qué", v: str(d.motivo) || "—" }, { k: "Después", v: aprobar ? "Lo habilita Informática" : `Se le avisa a ${str(d.quien)}` }],
        ok: aprobar ? "Aprobar" : "Rechazar",
        hecho: aprobar ? "Aprobado" : "Rechazado",
      };
    }
    case "habilitar": {
      const habilitar = d.decision !== "rechazar";
      return {
        etiqueta: habilitar ? "Habilitar acceso" : "Rechazar solicitud",
        titulo: `${str(d.quien)} · ${lista(d.modulos).join(", ")}`,
        filas: [{ k: "Después", v: habilitar ? `${str(d.quien)} ya puede entrar` : `Se le avisa a ${str(d.quien)}` }],
        ok: habilitar ? "Habilitar" : "Rechazar",
        hecho: habilitar ? "Habilitado" : "Rechazado",
      };
    }
    case "mantenimiento":
      return {
        etiqueta: "Mantenimiento",
        titulo: str(d.moduloNombre),
        filas: [{ k: "Cuándo", v: fecha(str(d.fecha)), mono: true }, { k: "Horario", v: `${str(d.desde)}–${str(d.hasta)}`, mono: true }, { k: "Avisa a", v: "Quienes lo usan" }, ...conFila("Nota", str(d.nota))],
        ok: "Programar",
        hecho: "Programado",
      };
    case "aviso":
      return {
        etiqueta: "Aviso en la portada",
        titulo: str(d.titulo),
        filas: [...conFila("Detalle", str(d.detalle)), { k: "Lo ven", v: d.modulo === "todos" ? "Todo el hospital" : `Quienes usan ${str(d.moduloNombre)}` }, ...conFila("Dura", d.horas ? `${str(d.horas)} h` : "", true)],
        ok: "Publicar",
        hecho: "Publicado",
      };
    case "ticket":
      return {
        etiqueta: "Ticket para Mesa de ayuda",
        titulo: str(d.titulo),
        filas: [...conFila("Área", str(d.area)), ...conFila("Equipo", str(d.equipo)), ...conFila("Urgencia", str(d.urgencia).replace(/^./, (c) => c.toUpperCase())), ...conFila("Detalle", str(d.detalle))],
        ok: "Crear ticket",
        hecho: "En cola",
      };
    case "recordatorio":
      return {
        etiqueta: "Recordatorio",
        titulo: str(d.texto),
        filas: [{ k: "Cuándo", v: `${fecha(str(d.fecha))} · ${str(d.hora)}`, mono: true }, ...conFila("Módulo", str(d.moduloNombre))],
        ok: "Agendar",
        hecho: "Agendado",
      };
    case "fijar":
      return { etiqueta: d.fijar ? "Fijar módulo" : "Desfijar módulo", titulo: str(d.moduloNombre), filas: [], ok: "Confirmar", hecho: d.fijar ? "Fijado" : "Desfijado" };
  }
}

/** Lo que Claude dice después de confirmar, y el texto del aviso de abajo (prototipo: confirmar()). */
export function textoHecho(t: TarjetaClaude): { msg: string; toast: string } {
  const d = t.datos;
  const nivel = NIVEL[str(d.nivel)] ?? str(d.nivel);
  const mod = str(d.moduloNombre);
  switch (t.clase) {
    case "acceso":
      return d.nivel === "quitar"
        ? { msg: `Listo. ${str(d.personaNombre)} ya no ve ${mod}. Quedó en la bitácora.`, toast: `${str(d.personaNombre)} · ${mod} · Sin acceso` }
        : { msg: `Listo. ${str(d.personaNombre)} ya tiene ${nivel} en ${mod}: le aparece en su portada al volver a entrar. Quedó en la bitácora.`, toast: `${str(d.personaNombre)} · ${mod} · ${nivel}` };
    case "grupo":
      return { msg: `Listo. ${lista(d.personas).length} personas de ${str(d.area)} ya tienen ${nivel} en ${mod}. Quedó en la bitácora.`, toast: `${str(d.area)} · ${mod} · ${nivel}` };
    case "solicitud":
      return { msg: d.jefatura ? `Listo. ${str(d.jefatura)} recibe tu pedido de ${mod} (${nivel}) en su campana. Cuando lo apruebe, Informática lo habilita y te aviso.` : `Listo. Informática recibe tu pedido de ${mod} (${nivel}).`, toast: d.jefatura ? `Solicitud enviada a ${str(d.jefatura)}` : "Solicitud enviada" };
    case "mantenimiento":
      return { msg: `Listo. ${mod} queda en mantenimiento el ${fecha(str(d.fecha))}, de ${str(d.desde)} a ${str(d.hasta)}. La portada se lo avisa a quienes lo usan.`, toast: `Mantenimiento programado · ${mod}` };
    case "recordatorio":
      return { msg: `Listo. Te lo recuerdo el ${fecha(str(d.fecha))} a las ${str(d.hora)} en la campana.`, toast: `Recordatorio · ${fecha(str(d.fecha))} ${str(d.hora)}` };
    default: {
      const v = vistaTarjeta(t);
      return { msg: "", toast: `${v.hecho}: ${v.titulo}` };
    }
  }
}

export function TarjetaConfirmacion({ t, ocupada, error, hecha, onConfirmar, onCancelar }: { t: TarjetaClaude; ocupada: boolean; error?: string | null; hecha?: string; onConfirmar: () => void; onCancelar: () => void }) {
  const v = vistaTarjeta(t);
  return (
    <div className="ccp-tj" style={t.estado === "hecha" ? { boxShadow: "inset 3px 0 0 var(--aldia)" } : undefined}>
      <div className="ccp-tj-eti">{v.etiqueta}</div>
      <div className="ccp-tj-tit">{v.titulo}</div>
      {v.filas.map((f) => (
        <div key={f.k} className="ccp-tj-f">
          <span>{f.k}</span>
          <span className={f.mono ? "ccp-mono" : undefined}>{f.v}</span>
        </div>
      ))}
      <div className="ccp-tj-pie">
        {t.estado === "pendiente" && (
          <>
            <button type="button" disabled={ocupada} onClick={onConfirmar} className="ccp-btn ccp-pri">
              {v.ok}
            </button>
            <button type="button" disabled={ocupada} onClick={onCancelar} className="ccp-btn ccp-sec">
              Cancelar
            </button>
          </>
        )}
        {t.estado === "hecha" && (
          <span className="ccp-hecho">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {v.hecho}
          </span>
        )}
        {t.estado === "hecha" && <span className="ccp-nota">{hecha ? `hoy ${hecha} · ` : ""}quedó en la bitácora</span>}
        {(t.estado === "cancelada" || t.estado === "deshecha") && <span style={{ fontSize: 13, color: "var(--tinta-3)" }}>{t.estado === "deshecha" ? "Deshecho. Quedó como antes." : "Cancelada. No se cambió nada."}</span>}
        {error && (
          <span role="alert" className="ccp-err">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
