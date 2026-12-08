"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BookOpen, CircleAlert, CornerDownLeft, Download, FileText, Mic, MicOff, Send, X } from "lucide-react";
import { URL_PORTAL } from "../src/shell/BotonPortal";
import { seguirConPantalla, type ResultadoNavegador } from "./bucle-cliente";
import { Caminante, type CaminanteRef } from "./Caminante";
import { accionTarjeta, info, preguntar, type InfoModulo, type RespuestaClaude, type TarjetaClaude } from "./cliente";
import { inyectarEstilos } from "./estilos";
import { Mascota, type EstadoMascota } from "./Mascota";
import { textoHecho, TarjetaConfirmacion, vistaTarjeta } from "./Tarjeta";

/* Panel de Claude EMBEBIDO en un módulo (fase 1, 7-dic-2026). Mismo diseño que el del portal (components/claude/Panel.tsx):
   flotante abajo a la derecha en escritorio, pantalla completa en el teléfono; mascota, tarjetas, fuentes y toast.
   Se baja con import() SOLO al tocar «Preguntale a Claude» (src/shell/BotonClaude.tsx): la carga inicial del módulo no cambia.
   Habla con POST /api/portal/claude/chat del propio módulo (claude/servidor.ts), que reenvía al portal por dentro.
   Claude puede manejar la página (claude/pantalla.ts): el muñeco camina hasta el elemento, lo toca y aparece la barra
   «Claude está usando la página · Detener». La conversación se guarda en ESTE navegador, por persona y módulo. */

const tamano = (b?: number) => (!b ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

type Mensaje = { id: string; rol: "user" | "assistant"; texto: string; fuentes?: string[]; tarjetas?: TarjetaClaude[]; archivos?: RespuestaClaude["archivos"]; abrir?: RespuestaClaude["abrir"]; bloqueo?: RespuestaClaude["bloqueo"] };

const MAX = 20;
const CLAVE = (modulo: string) => `hcmz-claude:${modulo}`;
export const CLAVE_REANUDAR = "hcmz-claude-reanudar";
const REVERSIBLES = ["acceso", "fijar"];
const SEGUNDOS_DESHACER = 6;

const BLOQUEO: Record<NonNullable<RespuestaClaude["bloqueo"]>, { titulo: string; texto: string }> = {
  sin_configurar: { titulo: "Claude todavía no está encendido", texto: "Informática lo está terminando de configurar." },
  tope_mensual: { titulo: "Se usó el presupuesto de este mes", texto: "Claude vuelve el 1.º del mes que viene. Si es urgente, escribile a Informática." },
  tope_diario: { titulo: "Llegaste al límite de hoy", texto: "Mañana podés seguir conversando con Claude." },
  rate_limit: { titulo: "Vas muy rápido", texto: "Esperá unos minutos y volvé a preguntar." },
};

/** Frases del panel según el tono de la persona (lib/claude/tono.ts del portal). */
const FRASES = {
  normal: { intro: "Qué onda. Pedime algo con tus palabras: te busco datos, te muestro dónde está cada cosa en esta página y lo que cambia algo te lo dejo para que lo confirmes.", pensando: ["Revisando…", "Dame un toque…", "Ya va…"], actuando: "Claude está usando la página" },
  relajo: { intro: "¿Qué onda? Decime qué ocupás: te busco datos, te enseño dónde está cada cosa de esta página y lo que cambia algo te lo dejo para que vos le des confirmar.", pensando: ["Dame un toque…", "Púchica, ya va…", "Revisando, aguantá…"], actuando: "Claude está usando la página" },
} as const;

const nuevoId = () => Math.random().toString(36).slice(2, 10);
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const movil = () => matchMedia("(max-width: 620px)").matches;

function leer(modulo: string, persona: string): Mensaje[] {
  try {
    const todo = JSON.parse(localStorage.getItem(CLAVE(modulo)) ?? "{}") as Record<string, Mensaje[]>;
    return Array.isArray(todo[persona]) ? todo[persona].slice(-MAX) : [];
  } catch {
    return [];
  }
}
function guardar(modulo: string, persona: string, mensajes: Mensaje[]) {
  try {
    const todo = JSON.parse(localStorage.getItem(CLAVE(modulo)) ?? "{}") as Record<string, Mensaje[]>;
    todo[persona] = mensajes.slice(-MAX);
    localStorage.setItem(CLAVE(modulo), JSON.stringify(todo));
  } catch {}
}

type Reconocedor = { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void };
const claseVoz = (): (new () => Reconocedor) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

type Reanudacion = { modulo: string; mensajes: { rol: "user" | "assistant"; texto: string }[]; continuar: string; resultados: ResultadoNavegador[] };

export function PanelClaude({ modulo, seccion, alCerrar, urlPortal = URL_PORTAL }: { modulo: string; seccion?: string; alCerrar: () => void; urlPortal?: string }) {
  inyectarEstilos();
  const [datos, setDatos] = useState<InfoModulo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [actuando, setActuando] = useState(false);
  const [gesto, setGesto] = useState<EstadoMascota | null>(null);
  const [toast, setToast] = useState<{ texto: string; tarjeta?: TarjetaClaude } | null>(null);
  const [tarjetaOcupada, setTarjetaOcupada] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [horas, setHoras] = useState<Record<string, string>>({});
  const [voz, setVoz] = useState(false);
  const [hayVoz, setHayVoz] = useState(false);
  const [dormido, setDormido] = useState(false);
  const [pensando, setPensando] = useState("Revisando…");
  const entrada = useRef<HTMLInputElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const caja = useRef<HTMLElement>(null);
  const avatar = useRef<HTMLSpanElement>(null);
  const caminante = useRef<CaminanteRef>(null);
  const detener = useRef(false);
  const reconocedor = useRef<Reconocedor | null>(null);
  const relojToast = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mensajesRef = useRef(mensajes);
  const tono = datos?.tono ?? "normal";
  const F = FRASES[tono];

  // Quién y con qué módulo: el servidor del módulo lo pregunta al portal (visibilidad incluida).
  useEffect(() => {
    let vivo = true;
    setHayVoz(claseVoz() !== null);
    void info().then((d) => {
      if (!vivo) return;
      setDatos(d);
      setCargando(false);
      if (d) setMensajes(leer(modulo, d.persona));
    });
    return () => {
      vivo = false;
    };
  }, [modulo]);

  useEffect(() => {
    mensajesRef.current = mensajes;
    if (datos) guardar(modulo, datos.persona, mensajes);
  }, [mensajes, datos, modulo]);

  useEffect(() => {
    cuerpo.current?.scrollTo({ top: cuerpo.current.scrollHeight, behavior: sinMovimiento() ? "auto" : "smooth" });
  }, [mensajes, ocupado]);

  useEffect(() => {
    if (!cargando && !actuando) entrada.current?.focus({ preventScroll: true });
  }, [cargando, actuando]);

  useEffect(() => {
    if (ocupado || voz) return;
    const t = setTimeout(() => setDormido(true), 20_000);
    return () => clearTimeout(t);
  }, [ocupado, voz, mensajes, texto]);

  // Escritorio: flotante debajo de la barra del módulo; abre con escala + opacidad (sin animación con movimiento reducido).
  useLayoutEffect(() => {
    const bajo = Array.from(document.querySelectorAll("body header")).reduce((m, el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.top < 8 + m && r.bottom < 200 ? Math.max(m, r.bottom) : m;
    }, 0);
    caja.current?.style.setProperty("--cc-arriba", `${Math.round((bajo || 56) + 14)}px`);
    if (!sinMovimiento() && !movil()) caja.current?.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, []);

  const cerrar = useCallback(() => {
    detener.current = true;
    const a = sinMovimiento() || movil() ? null : caja.current?.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 140, easing: "ease-in", fill: "forwards" });
    if (a) a.onfinish = alCerrar;
    else alCerrar();
  }, [alCerrar]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (actuando) detener.current = true;
      else cerrar();
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [cerrar, actuando]);

  const mostrarToast = useCallback((t: { texto: string; tarjeta?: TarjetaClaude }) => {
    if (relojToast.current) clearTimeout(relojToast.current);
    setToast(t);
    relojToast.current = setTimeout(() => setToast(null), (t.tarjeta ? SEGUNDOS_DESHACER : 4) * 1000);
  }, []);

  const animador = {
    ir: (el: Element) => caminante.current?.ir(el) ?? Promise.resolve(),
    tocar: (el: Element) => caminante.current?.tocar(el) ?? Promise.resolve(),
  };

  /** ir_a que tuvo que recargar la página: el pedido queda guardado y sigue cuando la persona vuelve a abrir a Claude. */
  const reanudarDespues = (historial: Reanudacion["mensajes"]) => (continuar: string, hechos: ResultadoNavegador[], actual: { id: string }, resto: { id: string }[], ruta: string) => {
    const r: Reanudacion = {
      modulo,
      mensajes: historial,
      continuar,
      resultados: [...hechos, { id: actual.id, texto: `Listo, abrí ${ruta}. Si necesitás ver qué hay, leé la pantalla.` }, ...resto.map((x) => ({ id: x.id, texto: "No se hizo: la página cambió antes.", error: true }))],
    };
    try {
      sessionStorage.setItem(CLAVE_REANUDAR, JSON.stringify(r));
    } catch {}
  };

  async function terminar(r: RespuestaClaude & { detenido?: boolean }) {
    setOcupado(false);
    setMensajes((ms) => [...ms, { id: nuevoId(), rol: "assistant", texto: r.texto || "Listo.", fuentes: r.fuentes, tarjetas: r.tarjetas, ...(r.archivos?.length ? { archivos: r.archivos.slice(0, 6) } : {}), abrir: r.abrir, bloqueo: r.bloqueo }]);
    setGesto(r.bloqueo ? "triste" : r.tarjetas.length ? "idea" : "habla");
    if (!r.bloqueo) setTimeout(() => setGesto((g) => (g === "habla" || g === "idea" ? null : g)), 2400);
    await caminante.current?.volver();
  }

  async function bucle(primera: RespuestaClaude, historial: Reanudacion["mensajes"]) {
    detener.current = false;
    const r = await seguirConPantalla({
      primera,
      seguir: (continuar, resultados) => preguntar({ mensajes: historial, continuar, resultados }),
      animador,
      detenido: () => detener.current,
      actuando: setActuando,
      reanudar: reanudarDespues(historial),
    });
    await terminar(r);
  }

  // Si pasa de 12 s, que la persona sepa que sigue trabajando (y no que se colgó).
  useEffect(() => {
    if (!ocupado) return;
    const t = setTimeout(() => setPensando("Sigo en eso, está tardando más de lo normal…"), 12_000);
    return () => clearTimeout(t);
  }, [ocupado]);

  const enviar = async (pregunta: string, atajo?: string) => {
    const t = pregunta.trim().slice(0, 2000);
    if (!t || ocupado || !datos?.habilitado) return;
    setDormido(false);
    const yo: Mensaje = { id: nuevoId(), rol: "user", texto: t };
    const historial = [...mensajesRef.current, yo];
    setMensajes(historial);
    setTexto("");
    setOcupado(true);
    setGesto(null);
    setPensando(F.pensando[Math.floor(Math.random() * F.pensando.length)]!);
    const api = historial.filter((m) => !m.bloqueo).slice(-MAX).map((m) => ({ rol: m.rol, texto: m.texto }));
    const r = await preguntar({ mensajes: api, ...(atajo ? { atajo } : {}) });
    await bucle(r, api);
  };

  // Volver de un ir_a que recargó la página: se sigue el pedido donde quedó.
  const retomado = useRef(false);
  useEffect(() => {
    if (!datos || retomado.current) return;
    retomado.current = true;
    let r: Reanudacion | null = null;
    try {
      r = JSON.parse(sessionStorage.getItem(CLAVE_REANUDAR) ?? "null") as Reanudacion | null;
      sessionStorage.removeItem(CLAVE_REANUDAR);
    } catch {}
    if (!r || r.modulo !== modulo) return;
    setOcupado(true);
    void preguntar({ mensajes: r.mensajes, continuar: r.continuar, resultados: r.resultados }).then((x) => bucle(x, r!.mensajes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos, modulo]);

  async function sobreTarjeta(t: TarjetaClaude, accion: "confirmar" | "cancelar") {
    setTarjetaOcupada(t.id);
    setErrores((e) => ({ ...e, [t.id]: "" }));
    const r = await accionTarjeta(accion, t.id);
    setTarjetaOcupada(null);
    if (!r.ok) return setErrores((e) => ({ ...e, [t.id]: r.error }));
    setMensajes((ms) => ms.map((m) => (m.tarjetas?.some((x) => x.id === r.tarjeta.id) ? { ...m, tarjetas: m.tarjetas.map((x) => (x.id === r.tarjeta.id ? r.tarjeta : x)) } : m)));
    if (accion === "confirmar") {
      setGesto("celebrar");
      setTimeout(() => setGesto((g) => (g === "celebrar" ? null : g)), 2400);
      setHoras((x) => ({ ...x, [r.tarjeta.id]: new Date().toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Guatemala" }) }));
      const h = textoHecho(r.tarjeta as never);
      if (REVERSIBLES.includes(r.tarjeta.clase)) mostrarToast({ texto: h.toast, tarjeta: r.tarjeta });
      else mostrarToast({ texto: r.aviso ?? h.toast });
      if (h.msg) setMensajes((ms) => [...ms, { id: nuevoId(), rol: "assistant", texto: h.msg }]);
    }
  }

  async function deshacer() {
    const t = toast?.tarjeta;
    if (!t) return;
    if (relojToast.current) clearTimeout(relojToast.current);
    setToast(null);
    const r = await accionTarjeta("deshacer", t.id);
    if (!r.ok) return mostrarToast({ texto: r.error });
    setMensajes((ms) => ms.map((m) => (m.tarjetas?.some((x) => x.id === r.tarjeta.id) ? { ...m, tarjetas: m.tarjetas.map((x) => (x.id === r.tarjeta.id ? r.tarjeta : x)) } : m)));
    mostrarToast({ texto: "Deshecho. Quedó como antes." });
  }

  function alternarVoz() {
    if (voz) return reconocedor.current?.stop();
    const C = claseVoz();
    if (!C) return;
    const rec = new C();
    rec.lang = "es-GT";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const dicho = Array.from(e.results)
        .map((x) => x[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (dicho) void enviar(dicho);
    };
    rec.onend = () => setVoz(false);
    rec.onerror = () => setVoz(false);
    reconocedor.current = rec;
    setVoz(true);
    setDormido(false);
    try {
      rec.start();
    } catch {
      setVoz(false);
    }
  }

  const ctx = datos?.contexto ?? null;
  const estado: EstadoMascota = voz ? "escuchando" : actuando ? "escribir" : ocupado ? "pensando" : (gesto ?? (dormido ? "dormido" : "quieto"));
  const pildoras = ctx
    ? [{ texto: `¿Qué puedo hacer en ${ctx.nombre}?`, atajo: `describir:${ctx.id}` }, { texto: "Explicame lo que hay en esta pantalla" }, ...(ctx.aviso ? [{ texto: `¿Por qué dice «${ctx.aviso}»?`, atajo: `estado:${ctx.id}` }] : [])]
    : [{ texto: "Explicame lo que hay en esta pantalla" }];
  const subtitulo = voz ? "Te escucho…" : actuando ? "Usando la página…" : datos?.papel === "informatica" ? "Informática · da accesos y programa mantenimientos" : "Ve lo que tu rol permite · pide accesos por vos";
  // En el teléfono, mientras Claude usa la página, el panel se esconde (queda la barra) para que se vea lo que hace.
  const escondido = actuando && movil();

  return (
    <>
      <aside ref={caja} data-cc-panel aria-label="Claude" className="ccp" hidden={escondido}>
        <div className="ccp-cab">
          <span ref={avatar} className="ccp-av">
            <Mascota estado={estado} ancho={30} principal />
          </span>
          <div className="ccp-tit">
            <span className="ccp-nom">Claude</span>
            <span aria-live="polite" className="ccp-sub">
              {subtitulo}
            </span>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="ccp-x">
            <X size={18} strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        {ctx && (
          <div className="ccp-ruta">
            {ctx.host || ctx.nombre}
            {seccion ? ` › ${seccion}` : ""}
          </div>
        )}

        <div ref={cuerpo} className="ccp-cuerpo">
          {cargando && (
            <div className="ccp-fila" role="status">
              <span className="ccp-av ccp-av-s">
                <Mascota estado="pensando" ancho={22} lite />
              </span>
              <span className="ccp-pensando">Revisando…</span>
            </div>
          )}
          {!cargando && !datos && <p className="ccp-intro">No pude hablar con el portal. Recargá la página y probá de nuevo.</p>}
          {!cargando && datos && !datos.habilitado && (
            <div className="ccp-bloq" role="status">
              <b>
                <CircleAlert size={14} strokeWidth={2} aria-hidden />
                {datos.aviso ?? "Claude todavía no está habilitado aquí."}
              </b>
              <span>Podés seguir usando Claude en el portal para lo demás.</span>
            </div>
          )}
          {!cargando && datos?.habilitado && mensajes.length === 0 && (
            <div className="ccp-el">
              <p className="ccp-intro">{F.intro}</p>
              <span className="ccp-eti">Probá con</span>
              {pildoras.map((s) => (
                <button key={s.texto} type="button" onClick={() => void enviar(s.texto, s.atajo)} className="ccp-sug">
                  <span>{s.texto}</span>
                  <CornerDownLeft size={14} strokeWidth={1.75} style={{ color: "var(--tinta-3)" }} aria-hidden />
                </button>
              ))}
            </div>
          )}

          {mensajes.map((m) =>
            m.rol === "user" ? (
              <div key={m.id} className="ccp-yo">
                {m.texto}
              </div>
            ) : (
              <div key={m.id} className="ccp-el">
                <div className="ccp-fila">
                  <span className="ccp-av ccp-av-s">
                    <Mascota estado={m.bloqueo ? "triste" : "quieto"} ancho={22} lite />
                  </span>
                  <div className="ccp-txt">
                    {m.bloqueo ? (
                      <div role="status" className="ccp-bloq">
                        <b>
                          <CircleAlert size={14} strokeWidth={2} aria-hidden />
                          {BLOQUEO[m.bloqueo].titulo}
                        </b>
                        <span>{BLOQUEO[m.bloqueo].texto}</span>
                      </div>
                    ) : (
                      <div className="ccp-msj">{m.texto}</div>
                    )}
                    {m.fuentes?.map((f) => (
                      <span key={f} className="ccp-fuente">
                        <BookOpen size={12} strokeWidth={1.75} aria-hidden />
                        {f}
                      </span>
                    ))}
                    {m.abrir && !/^whatsapp/i.test(m.abrir.modulo) && m.abrir.modulo !== modulo && (
                      <a className="ccp-fuente" href={`${urlPortal}/ir/${encodeURIComponent(m.abrir.modulo)}${m.abrir.seccion ? `#${encodeURIComponent(m.abrir.seccion)}` : ""}`}>
                        Abrir {m.abrir.nombre} ↗
                      </a>
                    )}
                  </div>
                </div>
                {m.archivos?.map((a) => (
                  <a key={a.id} className="ccp-arch" href={`${urlPortal}/ir/archivo-${encodeURIComponent(a.id)}`} download>
                    <FileText size={18} strokeWidth={1.75} aria-hidden />
                    <span className="ccp-arch-n">
                      <b>{a.nombre}</b>
                      <small>{[a.formato?.toUpperCase(), tamano(a.bytes), "también queda en Mis archivos del portal"].filter(Boolean).join(" · ")}</small>
                    </span>
                    <Download size={16} strokeWidth={2} aria-label="Descargar" />
                  </a>
                ))}
                {m.tarjetas
                  ?.filter((t) => t.clase !== "fijar")
                  .map((t) => (
                    <TarjetaConfirmacion key={t.id} t={t as never} ocupada={tarjetaOcupada === t.id} error={errores[t.id]} hecha={horas[t.id]} onConfirmar={() => void sobreTarjeta(t, "confirmar")} onCancelar={() => void sobreTarjeta(t, "cancelar")} />
                  ))}
              </div>
            ),
          )}

          {ocupado && (
            <div className="ccp-fila" role="status">
              <span className="ccp-av ccp-av-s">
                <Mascota estado="pensando" ancho={22} lite />
              </span>
              <span className="ccp-pensando">{actuando ? "Usando la página…" : pensando}</span>
            </div>
          )}
        </div>

        {ctx && !ocupado && mensajes.length > 0 && datos?.habilitado && (
          <div className="ccp-pils">
            {pildoras.map((p) => (
              <button key={p.texto} type="button" onClick={() => void enviar(p.texto, p.atajo)} className="ccp-pil">
                {p.texto}
              </button>
            ))}
          </div>
        )}

        <form
          className="ccp-form"
          onSubmit={(e) => {
            e.preventDefault();
            void enviar(texto);
          }}
        >
          <div className="ccp-ent">
            <input
              ref={entrada}
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setDormido(false);
              }}
              aria-label="Escribile a Claude"
              placeholder={voz ? "Te escucho…" : "Escribile a Claude…"}
              autoComplete="off"
              maxLength={2000}
              disabled={!datos?.habilitado}
              className={`ccp-in${voz ? " escucha" : ""}`}
            />
            {hayVoz && datos?.habilitado && (
              <button type="button" onClick={alternarVoz} aria-label={voz ? "Dejar de escuchar" : "Hablarle a Claude"} aria-pressed={voz} className="ccp-mic">
                {voz ? <MicOff size={18} strokeWidth={1.75} aria-hidden /> : <Mic size={18} strokeWidth={1.75} aria-hidden />}
              </button>
            )}
            <button type="submit" disabled={ocupado || !texto.trim() || !datos?.habilitado} aria-label="Enviar" className="ccp-btn ccp-pri ccp-env">
              <Send size={16} strokeWidth={1.75} aria-hidden />
              <span>Enviar</span>
            </button>
          </div>
          <div className="ccp-pie">
            <span>Claude solo ve lo que tu rol permite. Puede usar esta página, pero lo que cambia datos lo hacés vos.</span>
            <button type="button" onClick={() => setMensajes([])} className="ccp-cero">
              Empezar de cero
            </button>
          </div>
        </form>
      </aside>

      <Caminante ref={caminante} Mascota={Mascota as never} desde={() => (escondido ? null : (avatar.current?.getBoundingClientRect() ?? null))} />

      {actuando && (
        <div className="ccp-barra" data-cc-panel role="status">
          <i>
            <span style={{ display: "flex", borderRadius: 6, background: "var(--tinta)", padding: 3 }}>
              <Mascota estado="escribir" ancho={16} lite />
            </span>
          </i>
          <span>{F.actuando}</span>
          <button
            type="button"
            onClick={() => {
              detener.current = true;
            }}
          >
            Detener
          </button>
        </div>
      )}

      {toast && (
        <div role="status" className="ccp-toast" data-cc-panel>
          <span>{toast.texto}</span>
          {toast.tarjeta && (
            <button type="button" onClick={() => void deshacer()}>
              Deshacer
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** Para el portal y pruebas: lo que pasa en la tarjeta. */
export { vistaTarjeta };
