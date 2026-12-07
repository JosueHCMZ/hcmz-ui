"use client";

import { createElement as h, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { inyectarEstilos } from "./estilos";

inyectarEstilos();

/* El muñeco de Claude (handoff «Claude en el Portal» §3). Port 1:1 de claude-mascota.js: SVG de píxeles sobre una rejilla de
   17 × 10 (cuerpo x 2–15, y 0–8; brazos y 4–6; patas y 8–10), con volumen (luz, sombra, tramado, degradados), 30 estados,
   ropa y vehículos. Copia del portal (components/claude/Mascota.tsx) para el panel embebido de los módulos; se baja solo al tocar el botón.
   prefers-reduced-motion: sin animaciones (mascota.css). `lite`: sin tramado ni degradados; anima solo con el cursor encima. */

export const NARANJA = "#D77757";
const OJO = "#282C34",
  CREMA = "#EFE9DE",
  ROJO = "#C8463A",
  CUERO = "#7A4A2A",
  GAFA = "#9AA3A6",
  MADERA = "#8B5A2B",
  MADERA2 = "#6B4220",
  REMO = "#A0703A",
  AGUA = "#9CC3D6",
  BLANCO = "#F7F6F2",
  HIERRO = "#5C6663",
  ORO = "#E8B84A",
  ORO2 = "#B98A2A",
  TEAL = "#4FA3A5",
  TEAL2 = "#2F7779",
  MORADO = "#6B4FA0",
  MORADO2 = "#4A3474",
  AZUL = "#2E5E8C",
  AMARILLO = "#F2C14E",
  NEGRO = "#1E2226",
  CAFE = "#8A5A33",
  CAFE2 = "#5E3B1F",
  SIRENA_A = "#D03B3B",
  SIRENA_B = "#3B6FD0",
  VIDRIO = "#CFE3EA",
  BORDE = "#7A3A26",
  SOMBRA = "#B65E42",
  LUZ = "#EBA184",
  BRILLO = "#F8D9CB",
  MEJILLA = "#E77F78";

export const ESTADOS = ["bengala", "brindis", "quieto", "mirar", "saludo", "salto", "contento", "pensando", "correr", "escuchando", "dormido", "baile", "cafe", "leer", "malabares", "guino", "sorpresa", "duda", "amor", "idea", "brillar", "escribir", "telefono", "pesas", "meditar", "girar", "aplaudir", "llorar", "escanear", "celebrar"] as const;
/* «habla» y «triste» no están en el prototipo: el panel los usa mientras Claude contesta y cuando no puede (bloqueo, error). */
export type EstadoMascota = (typeof ESTADOS)[number] | "caer" | "habla" | "triste";

export const ACCESORIOS = {
  ninguno: { nombre: "Clásico" }, navidad: { nombre: "Navidad", top: -6 }, aviador: { nombre: "Aviador", top: -6 },
  medico: { nombre: "Médico", top: -5 }, enfermera: { nombre: "Enfermería", top: -5 }, casco: { nombre: "Mantenimiento", top: -5 },
  auriculares: { nombre: "Mesa de ayuda", top: -5 }, birrete: { nombre: "Graduación", top: -6 }, vaquero: { nombre: "Vaquero", top: -6 },
  corona: { nombre: "Corona", top: -6 }, lentes: { nombre: "Lentes de sol" }, mago: { nombre: "Mago", top: -10 },
  fiesta: { nombre: "Fiesta", top: -8 }, pirata: { nombre: "Pirata", top: -5 }, astronauta: { nombre: "Astronauta", top: -7 },
  cirujano: { nombre: "Quirófano", top: -4 }, chef: { nombre: "Cocina", top: -9 }, bombero: { nombre: "Bombero", top: -5 },
  detective: { nombre: "Detective", top: -5 }, dj: { nombre: "DJ", top: -4 }, heroe: { nombre: "Héroe" }, vikingo: { nombre: "Vikingo", top: -6 }, ninja: { nombre: "Ninja" },
} as const satisfies Record<string, { nombre: string; top?: number }>;
export type Accesorio = keyof typeof ACCESORIOS;

export const VEHICULOS = {
  caminar: { nombre: "Caminando" }, avion: { nombre: "Avión", vb: [-9, -6, 34, 18] }, bote: { nombre: "Bote", vb: [-5, -6, 28, 18] },
  cohete: { nombre: "Cohete", vb: [-11, -6, 34, 20] }, patineta: { nombre: "Patineta", vb: [-2, -6, 21, 19] },
  globo: { nombre: "Globo", vb: [-2, -22, 21, 35] }, ambulancia: { nombre: "Ambulancia", vb: [-7, -6, 31, 19] },
  ovni: { nombre: "Ovni", vb: [-4, -15, 25, 28] }, escoba: { nombre: "Escoba", vb: [-11, -10, 30, 22] }, paraguas: { nombre: "Paraguas", vb: [-3, -13, 23, 26] },
  helicoptero: { nombre: "Helicóptero", vb: [-9, -9, 38, 22] }, camilla: { nombre: "Camilla", vb: [-5, -6, 30, 20] }, nube: { nombre: "Nube", vb: [-5, -6, 28, 19] },
} as const satisfies Record<string, { nombre: string; vb?: readonly number[] }>;
export type Vehiculo = keyof typeof VEHICULOS;

/* Los ojos siguen al cursor y el cuerpo se inclina hacia él (solo los muñecos que no son «lite»). Un solo oyente para todos. */
let oyente = false;
function seguirCursor() {
  if (oyente || typeof window === "undefined") return;
  oyente = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let pend = false,
    mx = 0,
    my = 0;
  window.addEventListener(
    "pointermove",
    (ev) => {
      mx = ev.clientX;
      my = ev.clientY;
      if (pend) return;
      pend = true;
      requestAnimationFrame(() => {
        pend = false;
        document.querySelectorAll<SVGElement>("svg[data-cc-ojos]").forEach((el) => {
          const b = el.getBoundingClientRect();
          if (!b.width) return;
          const dx = mx - (b.left + b.width / 2),
            dy = my - (b.top + b.height / 2);
          const d = Math.hypot(dx, dy) || 1;
          const f = Math.min(1, d / 160);
          el.style.setProperty("--cc-ox", `${((dx / d) * f * 0.6).toFixed(2)}px`);
          el.style.setProperty("--cc-oy", `${((dy / d) * f * 0.45).toFixed(2)}px`);
          const cerca = Math.max(0, 1 - d / 280);
          el.style.setProperty("--cc-lean", `${((dx / d) * cerca * 9).toFixed(1)}deg`);
        });
      });
    },
    { passive: true },
  );
}

let uid = 0;
const MECANICAS = new Set(["cc-helice", "cc-rotor", "cc-sirena", "cc-llama", "cc-parpadeo"]);
/* Todas las animaciones van a ×1,7 de su duración base, salvo las mecánicas. */
const lento = (v: string) => `${(parseFloat(v) * 1.7).toFixed(2)}s`;
const an = (n: string, dur: string, extra?: string, fn?: string): CSSProperties => {
  const f = MECANICAS.has(n) ? (x: string) => x : lento;
  return { animation: `${n} ${f(dur)} ${fn || "steps(1,end)"} infinite ${extra && /^-?[\d.]+s$/.test(extra) ? f(extra) : extra || ""}` };
};

type Look = { accesorio?: Accesorio; vehiculo?: Vehiculo | null; lite?: boolean; principal?: boolean };

function dibujar(estado: EstadoMascota, ancho: number, look: Look, id: number): ReactNode {
  const acc: Accesorio = look.accesorio ?? "ninguno";
  const veh = look.vehiculo && look.vehiculo !== "caminar" ? look.vehiculo : null;
  let k = 0;
  const r = (x: number, y: number, w: number, alto: number, fill: string | null, style?: CSSProperties, extra?: Record<string, unknown>) =>
    h("rect", { key: `r${k++}`, x, y, width: w, height: alto, fill: fill ?? undefined, style, ...(extra || {}) });
  const g = (style: CSSProperties | null | undefined, ...hijos: ReactNode[]) => h("g", { key: `g${k++}`, style: style ?? undefined }, ...hijos);
  const e = estado || "quieto";
  const lite = !!look.lite;
  const TODO: Partial<Record<EstadoMascota, CSSProperties>> = {
    quieto: lite ? an("cc-bob", "2.4s") : { ...an("cc-vivo", "2s", "", "ease-in-out"), transformOrigin: "50% 100%" },
    bengala: { ...an("cc-vivo", "1.6s", "", "ease-in-out"), transformOrigin: "50% 100%" },
    brindis: { ...an("cc-vivo", "2s", "", "ease-in-out"), transformOrigin: "50% 100%" },
    mirar: an("cc-bob", "2.4s"),
    saludo: an("cc-bob", "1.2s"),
    contento: an("cc-salto", "1.6s"),
    salto: an("cc-brinco", ".9s", "", "cubic-bezier(.3,0,.3,1)"),
    pensando: an("cc-caminar", "1.2s"),
    correr: an("cc-bob", ".22s"),
    dormido: { ...an("cc-respirar", "3s", "", "ease-in-out"), transformOrigin: "50% 100%" },
    escuchando: { ...an("cc-ladeo", "2.4s"), transformOrigin: "50% 100%" },
    baile: { ...an("cc-baile", ".5s"), transformOrigin: "50% 100%" },
    cafe: an("cc-bob", "3s"),
    leer: an("cc-bob", "3.2s"),
    malabares: an("cc-bob", ".6s"),
    guino: an("cc-bob", "2s"),
    caer: {},
    escribir: an("cc-bob", "1.6s"),
    telefono: an("cc-bob", "2s"),
    pesas: an("cc-bob", ".8s"),
    meditar: an("cc-levitar", "2.6s", "", "ease-in-out"),
    girar: { ...an("cc-girar", "1s", "", "linear"), transformOrigin: "50% 50%" },
    aplaudir: an("cc-bob", ".3s"),
    llorar: an("cc-bob", "1.4s"),
    escanear: an("cc-bob", "2s"),
    celebrar: an("cc-brinco", ".8s", "", "cubic-bezier(.3,0,.3,1)"),
    habla: an("cc-bob", "1.2s"),
    triste: { ...an("cc-respirar", "3.4s", "", "ease-in-out"), transformOrigin: "50% 100%" },
  };
  const arriba = { transform: "translateY(-2px)" };
  const brazoI = ({
    contento: an("cc-brazo", "1.2s"), correr: an("cc-pata", ".22s", "-.11s"), caer: arriba, salto: an("cc-brazo", ".9s"), baile: an("cc-saludo", ".5s", "-.25s"),
    malabares: an("cc-pata", ".3s"), leer: { transform: "translateY(-1px)" }, escribir: an("cc-pata", ".18s"), pesas: an("cc-levantar", ".8s", "", "ease-in-out"),
    aplaudir: an("cc-aplauso-i", ".3s"), celebrar: an("cc-saludo", ".4s", "-.2s"), meditar: { transform: "translateY(1px)" }, triste: { transform: "translateY(1px)" },
  } as Partial<Record<EstadoMascota, CSSProperties>>)[e];
  const brazoD = ({
    saludo: an("cc-saludo", ".5s"), contento: an("cc-saludo", ".5s"), correr: an("cc-pata", ".22s"), caer: arriba, salto: an("cc-saludo", ".45s"), quieto: an("cc-brazo", "5s"),
    mirar: an("cc-brazo", "3s", "-1s"), baile: an("cc-saludo", ".5s"), malabares: an("cc-pata", ".3s", "-.15s"), bengala: { transform: "translateY(-2px)" }, brindis: { transform: "translateY(-1px)" },
    cafe: an("cc-brazo", "2s"), leer: { transform: "translateY(-1px)" }, escribir: an("cc-pata", ".18s", "-.09s"), telefono: { transform: "translate(-1px,-3px)" },
    pesas: an("cc-levantar", ".8s", "", "ease-in-out"), aplaudir: an("cc-aplauso-d", ".3s"), celebrar: an("cc-saludo", ".4s"), escanear: { transform: "translateY(-1px)" }, meditar: { transform: "translateY(1px)" }, triste: { transform: "translateY(1px)" },
  } as Partial<Record<EstadoMascota, CSSProperties>>)[e];
  const ojos = ({
    quieto: { transform: "translate(var(--cc-ox,0px),var(--cc-oy,0px))", transition: "transform .12s" }, sorpresa: { transform: "translateY(-.5px)" }, pensando: an("cc-mirar", "2.4s"),
    mirar: an("cc-mirar", "3s"), escuchando: { transform: "translateY(1px)" }, leer: { transform: "translateY(1px)" }, escribir: { transform: "translateY(1px)" },
    pesas: { transform: "translateY(-1px)" }, malabares: { transform: "translateY(-1px)" }, triste: { transform: "translateY(.8px)" },
    habla: { transform: "translate(var(--cc-ox,0px),var(--cc-oy,0px))", transition: "transform .12s" },
  } as Partial<Record<EstadoMascota, CSSProperties>>)[e];
  const vel = ({ pensando: ".4s", correr: ".22s", contento: "1.6s", baile: ".25s" } as Partial<Record<EstadoMascota, string>>)[e];
  const pata = (x: number, fase: number) =>
    g(vel ? an("cc-pata", vel, fase ? `-${parseFloat(vel) / 2}s` : "0s") : undefined, r(x - 0.45, 8, 1.9, 2.45, BORDE), r(x, 8, 1, 2, NARANJA), r(x, 9.4, 1, 0.6, SOMBRA));
  const parpadeo: CSSProperties = { transformOrigin: "50% 60%", animation: `cc-parpadeo ${(4.2 + (id % 5) * 0.9).toFixed(1)}s linear infinite` };
  const feliz = e === "contento" || e === "saludo" || e === "baile" || e === "brillar" || e === "celebrar" || e === "aplaudir";
  const ojo = (x: number, lado: "i" | "d") =>
    e === "meditar"
      ? r(x - 0.3, 3, 1.6, 0.5, OJO)
      : e === "llorar"
        ? g(null, r(x - 0.3, 2.6, 1.6, 0.5, OJO), g(an("cc-lagrima", ".9s", lado === "i" ? "0s" : "-.45s", "linear"), r(x + 0.2, 3.3, 0.6, 1, AGUA)))
        : e === "dormido" || (e === "guino" && lado === "i")
          ? r(x - 0.2, 3.4, 1.4, 0.5, OJO)
          : e === "sorpresa"
            ? g(null, r(x - 0.2, 1.6, 1.4, 2.6, OJO), r(x, 1.8, 0.5, 0.5, "#FFFFFF"))
            : e === "amor"
              ? g(null, r(x - 0.4, 2, 0.7, 0.7, ROJO), r(x + 0.5, 2, 0.7, 0.7, ROJO), r(x - 0.2, 2.6, 1.2, 0.7, ROJO), r(x + 0.15, 3.2, 0.5, 0.5, ROJO))
              : feliz
                ? g(null, r(x - 0.4, 2.4, 0.5, 0.5, OJO), r(x, 2, 1, 0.5, OJO), r(x + 1, 2.4, 0.5, 0.5, OJO))
                : g(parpadeo, r(x, 2, 1, 2, OJO), r(x + 0.1, 2.15, 0.4, 0.4, "#FFFFFF"), r(x + 0.62, 3.35, 0.22, 0.22, "#FFFFFF", { opacity: 0.7 }));
  const boca =
    e === "contento" || e === "saludo" || e === "baile" || e === "malabares" || e === "celebrar" || e === "aplaudir"
      ? [r(7, 4.4, 0.5, 0.5, OJO), r(7.5, 4.9, 2, 0.5, OJO), r(9.5, 4.4, 0.5, 0.5, OJO)]
      : e === "pensando" || e === "duda"
        ? [r(7.6, 5, 0.9, 0.45, OJO), r(8.5, 4.75, 0.9, 0.45, OJO)]
        : e === "caer" || e === "salto" || e === "sorpresa"
          ? [r(8, 4.6, 1, 1.1, OJO)]
          : e === "llorar" || e === "triste"
            ? [r(7.4, 5.4, 0.5, 0.5, OJO), r(7.9, 4.9, 1.2, 0.5, OJO), r(9.1, 5.4, 0.5, 0.5, OJO)]
            : e === "meditar" || e === "telefono"
              ? [r(7.9, 5, 1.2, 0.45, OJO)]
              : e === "habla"
                ? [g({ ...an("cc-habla", ".32s", "", "ease-in-out"), transformOrigin: "50% 0%" }, r(7.8, 4.6, 1.4, 1, OJO))]
              : e === "amor" || e === "brillar"
                ? [r(7.4, 4.6, 0.5, 0.5, OJO), r(7.9, 5.1, 1.2, 0.5, OJO), r(9.1, 4.6, 0.5, 0.5, OJO)]
                : [];
  const rubor = e === "amor" || e === "guino" ? 1 : 0.85;
  const mejillas = e === "dormido" || e === "triste" ? [] : [r(2.8, 4.5, e === "amor" ? 2 : 1.6, 0.6, MEJILLA, { opacity: rubor }), r(e === "amor" ? 12.2 : 12.6, 4.5, e === "amor" ? 2 : 1.6, 0.6, MEJILLA, { opacity: rubor })];
  const gid = `ccg${id}`;
  const defs = lite
    ? null
    : h(
        "defs",
        { key: "defs" },
        h("radialGradient", { id: `${gid}l`, cx: "28%", cy: "18%", r: "85%" }, h("stop", { offset: "0", stopColor: "#FFFFFF", stopOpacity: 0.42 }), h("stop", { offset: ".5", stopColor: "#FFFFFF", stopOpacity: 0 })),
        h("linearGradient", { id: `${gid}s`, x1: "0", y1: "0", x2: ".35", y2: "1" }, h("stop", { offset: ".45", stopColor: "#5A1E0E", stopOpacity: 0 }), h("stop", { offset: "1", stopColor: "#5A1E0E", stopOpacity: 0.38 })),
        h("radialGradient", { id: `${gid}p` }, h("stop", { offset: "0", stopColor: "#202826", stopOpacity: 0.32 }), h("stop", { offset: ".7", stopColor: "#202826", stopOpacity: 0.08 }), h("stop", { offset: "1", stopColor: "#202826", stopOpacity: 0 })),
        h("radialGradient", { id: `${gid}b`, cx: "50%", cy: "60%", r: "60%" }, h("stop", { offset: "0", stopColor: "#FFB08A", stopOpacity: 0.28 }), h("stop", { offset: "1", stopColor: "#FFB08A", stopOpacity: 0 })),
      );
  const volumen = lite
    ? []
    : ["b", "l", "s"].map((s) => h("rect", { key: `v${s}`, x: 2, y: 0, width: 13, height: 8, fill: `url(#${gid}${s})`, shapeRendering: "auto" }));
  const destello =
    e === "brillar" || (look.principal && !lite) ? [g(an("cc-destello", e === "brillar" ? "1.4s" : "7s", "", "linear"), r(2.4, 0.3, 0.7, 7.4, "#FFFFFF", { opacity: 0.6 }), r(3.5, 0.3, 0.35, 7.4, "#FFFFFF", { opacity: 0.6 }))] : [];
  const ditherS = lite ? [] : [3, 5, 7, 9, 11, 13].map((x) => r(x, 6.85, 0.5, 0.5, SOMBRA)).concat([2, 4, 6].map((y) => r(13.85, y, 0.5, 0.5, SOMBRA)));
  const brazo = (x: number) => [r(x - 0.45, 3.55, 2.9, 2.9, BORDE), r(x, 4, 2, 2, NARANJA), r(x, 5.4, 2, 0.6, SOMBRA), r(x + 0.2, 4.2, 0.5, 0.5, LUZ)];

  // Ropa: lo que va detrás de los ojos, los ojos, y lo que va encima
  const atras: ReactNode[] = [],
    encima: ReactNode[] = [];
  if (acc === "aviador") {
    atras.push(r(3, 1.4, 3, 2.6, GAFA), r(11, 1.4, 3, 2.6, GAFA), r(6, 2.2, 5, 0.9, CUERO));
    encima.push(r(2, -1.2, 13, 1.6, CUERO), r(1.4, 0.2, 1, 2.4, CUERO), r(14.6, 0.2, 1, 2.4, CUERO));
  }
  if (acc === "navidad") encima.push(r(4, -3, 8, 2.2, ROJO), r(10, -4, 3, 1.2, ROJO), r(12.6, -5.4, 2.8, 2.8, OJO), r(13, -5, 2, 2, BLANCO), r(1.6, -1.4, 13.8, 1.8, OJO), r(2, -1, 13, 1, BLANCO));
  if (acc === "medico") {
    encima.push(r(2, -1.6, 13, 2.2, TEAL), r(2, 0.2, 13, 0.4, TEAL2), r(14.6, -0.8, 2, 0.9, TEAL), r(15.4, 0.1, 0.9, 1.2, TEAL));
    atras.push(r(5, 5.4, 0.8, 2, GAFA), r(11.2, 5.4, 0.8, 2, GAFA), r(5, 7, 7, 0.6, GAFA), r(7.6, 6.6, 1.8, 1.4, HIERRO));
  }
  if (acc === "enfermera") encima.push(r(3.6, -2.4, 9.8, 2.8, OJO), r(4, -2, 9, 2, BLANCO), r(8, -1.9, 1, 1.8, ROJO), r(7.1, -1.4, 2.8, 0.7, ROJO));
  if (acc === "casco") encima.push(r(3, -2.2, 11, 2.6, AMARILLO), r(1.4, 0.1, 14.2, 0.9, ORO2), r(8, -2.8, 1, 0.7, ORO2), r(4, -1.6, 2, 0.5, "#F8DA8A"));
  if (acc === "auriculares") encima.push(r(2, -1.6, 13, 0.9, HIERRO), r(1.4, -1.2, 1, 2.4, HIERRO), r(14.6, -1.2, 1, 2.4, HIERRO), r(0.6, 1, 2, 3.2, OJO), r(14.4, 1, 2, 3.2, OJO), r(1.4, 4, 0.6, 1.8, HIERRO), r(1.4, 5.6, 3, 0.6, HIERRO), r(4.2, 5.3, 1, 1, OJO));
  if (acc === "birrete") encima.push(r(4, -1.6, 9, 1.8, NEGRO), r(0.5, -2.8, 16, 1.2, NEGRO), r(8, -3.2, 1, 0.5, ORO), r(15.4, -1.8, 0.6, 3.4, ORO), r(15, 1.4, 1.4, 1.4, ORO));
  if (acc === "vaquero") encima.push(r(4, -3.6, 9, 3, CAFE), r(4, -1.2, 9, 0.7, CAFE2), r(-0.6, -0.6, 18.2, 1.1, CAFE), r(7.5, -3.6, 2, 0.6, CAFE2));
  if (acc === "corona") encima.push(r(4, -1.4, 9, 1.4, ORO), r(4, -2.6, 1.2, 1.2, ORO), r(7.9, -3.2, 1.2, 1.8, ORO), r(11.8, -2.6, 1.2, 1.2, ORO), r(6, -1, 1, 0.8, ROJO), r(10, -1, 1, 0.8, AZUL), r(8.1, -2.8, 0.8, 0.5, BLANCO, an("cc-brillo", "2.6s")));
  if (acc === "lentes") encima.push(r(3, 1.5, 4, 2.4, NEGRO), r(10, 1.5, 4, 2.4, NEGRO), r(7, 2, 3, 0.6, NEGRO), r(3.5, 1.9, 1, 0.5, BLANCO, an("cc-brillo", "3s")), r(10.5, 1.9, 1, 0.5, BLANCO, an("cc-brillo", "3s", "-.2s")));
  if (acc === "mago")
    encima.push(r(1, -0.4, 15, 0.9, MORADO2), r(4, -1.8, 9, 1.5, MORADO), r(5, -3.4, 7, 1.7, MORADO), r(6, -5, 5, 1.7, MORADO), r(7, -6.6, 3, 1.7, MORADO), r(8, -8, 1.6, 1.5, MORADO), r(9.2, -8.6, 1.2, 0.8, MORADO), r(6, -2.8, 0.8, 0.8, AMARILLO, an("cc-brillo", "1.8s")), r(9.4, -4.6, 0.8, 0.8, AMARILLO, an("cc-brillo", "1.8s", "-.9s")), r(7.4, -1.2, 0.8, 0.8, AMARILLO));
  if (acc === "fiesta") encima.push(r(6, -1.2, 5, 1.4, TEAL), r(6.6, -2.5, 3.8, 1.4, AMARILLO), r(7.2, -3.8, 2.6, 1.4, ROJO), r(7.8, -4.9, 1.4, 1.2, TEAL), r(7.5, -6.2, 2, 1.6, OJO), r(7.8, -5.9, 1.4, 1, BLANCO), r(4, 0.2, 0.6, 0.6, ROJO), r(12.6, -0.6, 0.6, 0.6, AMARILLO));
  if (acc === "pirata") encima.push(r(2, -1.4, 13, 2, ROJO), r(3, -0.9, 1, 0.6, BLANCO), r(7, -0.9, 1, 0.6, BLANCO), r(11, -0.9, 1, 0.6, BLANCO), r(15, -0.8, 1.6, 1.2, ROJO), r(15.8, 0.3, 1, 1.6, ROJO), r(3.4, 1.5, 2.2, 2.6, NEGRO), r(5.6, 1.9, 9.4, 0.5, NEGRO));
  if (acc === "astronauta")
    encima.push(h("rect", { key: "casco", x: 0.4, y: -2.2, width: 16.2, height: 9.4, rx: 2.5, fill: VIDRIO, fillOpacity: 0.28, stroke: GAFA, strokeWidth: 0.7 }), r(8.2, -4, 0.6, 1.8, HIERRO), r(7.9, -4.8, 1.2, 1, ROJO, an("cc-sirena", "1s")), r(2.2, -1.2, 2, 0.6, BLANCO, { opacity: 0.8 }));

  const contorno = (l: [number, number, number, number, string][]) => [...l.map(([x, y, w, a]) => r(x - 0.4, y - 0.4, w + 0.8, a + 0.8, OJO)), ...l.map(([x, y, w, a, c]) => r(x, y, w, a, c))];
  const capa: ReactNode[] = [];
  if (acc === "cirujano") encima.push(r(2, -1.4, 13, 2, "#5B8FB9"), r(3, -1, 0.6, 0.6, "#8DB6D6"), r(7, -0.8, 0.6, 0.6, "#8DB6D6"), r(11, -1, 0.6, 0.6, "#8DB6D6"), r(3, 4, 11, 3.2, "#A9CBE0"), r(3, 4.9, 11, 0.4, "#8DB6D6"), r(3, 5.9, 11, 0.4, "#8DB6D6"), r(1.6, 4.4, 1.4, 0.5, "#A9CBE0"), r(14, 4.4, 1.4, 0.5, "#A9CBE0"));
  if (acc === "chef") encima.push(...contorno([[3, -1.4, 11, 1.8, BLANCO], [4, -4, 9, 2.8, BLANCO], [3.2, -6.4, 3.6, 2.8, BLANCO], [6.6, -7.6, 3.8, 3.8, BLANCO], [10.2, -6.4, 3.6, 2.8, BLANCO]]), r(4, -1, 9, 0.4, GAFA));
  if (acc === "bombero") encima.push(r(3, -2.6, 11, 2.8, ROJO), r(0.5, -0.2, 16, 1, "#9E2E25"), r(7.4, -2.4, 2.2, 1.8, ORO), r(8.1, -2, 0.8, 1, ORO2), r(4, -2.2, 1.6, 0.5, "#E06A5E"));
  if (acc === "detective")
    encima.push(r(3, -2.6, 11, 2.8, "#9C7A4E"), r(1.6, -0.2, 13.8, 0.9, "#7D5F3A"), r(4.4, -2.2, 0.6, 0.6, "#7D5F3A"), r(6.6, -1.6, 0.6, 0.6, "#7D5F3A"), r(8.8, -2.2, 0.6, 0.6, "#7D5F3A"), r(11, -1.6, 0.6, 0.6, "#7D5F3A"), r(7.8, -3.4, 1.4, 0.8, "#7D5F3A"), r(16.2, 2, 3.2, 3.2, HIERRO), r(16.7, 2.5, 2.2, 2.2, VIDRIO), r(17, 2.7, 0.6, 0.6, BLANCO), r(15.6, 5, 1, 1.6, CAFE2));
  if (acc === "dj")
    encima.push(r(3, -1.6, 11, 2, SIRENA_B), r(-1.2, -0.2, 5, 0.8, "#244E9E"), r(8, -2, 1, 0.5, "#244E9E"), r(0.6, 1, 2, 3.2, TEAL), r(14.4, 1, 2, 3.2, TEAL), r(1, -0.4, 1, 1.4, NEGRO), r(15, -0.4, 1, 1.4, NEGRO), r(1, 2, 0.6, 1.2, "#7FD0D2", an("cc-sirena", ".5s")), r(15.4, 2, 0.6, 1.2, "#7FD0D2", an("cc-sirena", ".5s", "-.25s")));
  if (acc === "heroe") {
    capa.push(g({ ...an("cc-vaiven", "1.2s", "", "ease-in-out"), transformOrigin: "50% 0%" }, r(0.6, 1.4, 15.8, 9.8, "#7E211A"), r(1, 1.8, 15, 9, ROJO), r(1, 10, 15, 0.8, "#9E2E25")));
    atras.push(r(2.6, 1.2, 11.8, 3.2, AZUL), r(3.4, 1.6, 2.2, 2.4, BLANCO), r(11.4, 1.6, 2.2, 2.4, BLANCO), r(1, 1.6, 1.6, 0.7, AZUL), r(0.4, 2.2, 1, 0.6, AZUL));
    encima.push(r(7.2, 5.2, 2.6, 2.4, ORO), r(7.8, 5.6, 1.4, 1.6, ROJO));
  }
  if (acc === "vikingo") encima.push(r(3, -2.2, 11, 2.6, GAFA), r(2, -0.2, 13, 0.9, HIERRO), r(8, -2.8, 1, 0.8, HIERRO), r(4, -1.8, 0.5, 0.5, BLANCO), r(1, -3, 1.4, 2.4, CREMA), r(0.2, -4.6, 1.2, 1.8, CREMA), r(-0.4, -5.6, 0.8, 1.2, CREMA), r(14.6, -3, 1.4, 2.4, CREMA), r(15.6, -4.6, 1.2, 1.8, CREMA), r(16.6, -5.6, 0.8, 1.2, CREMA));
  if (acc === "ninja") encima.push(r(2, 0.3, 13, 1.3, NEGRO), r(7.6, 0.5, 1.8, 0.9, ROJO), g({ ...an("cc-vaiven", ".8s", "", "ease-in-out"), transformOrigin: "0% 0%" }, r(15, 0.6, 2.2, 0.7, NEGRO), r(16.8, 1.1, 1.8, 0.7, NEGRO), r(18.2, 1.8, 1.2, 0.7, NEGRO)));

  // Lo que tiene en las manos
  const manos: ReactNode[] = [];
  if (e === "cafe") manos.push(r(16.4, 3, 2.8, 2.8, OJO), r(16.8, 3.4, 2, 2, BLANCO), r(19.2, 3.6, 0.7, 1.4, OJO), g({ ...an("cc-vapor", "1.6s", "", "linear"), fill: "var(--tinta-3)" }, r(17.2, 1.6, 0.6, 0.6, null)), g({ ...an("cc-vapor", "1.6s", "-.8s", "linear"), fill: "var(--tinta-3)" }, r(18, 1, 0.6, 0.6, null)));
  if (e === "leer") manos.push(r(4.6, 4.4, 7.8, 3.4, AZUL), r(5, 4.8, 3.2, 2.6, BLANCO), r(8.8, 4.8, 3.2, 2.6, BLANCO), r(8.3, 4.4, 0.4, 3.4, "#1E3E5C"), r(5.6, 5.4, 2, 0.3, GAFA), r(9.4, 5.4, 2, 0.3, GAFA), r(5.6, 6.2, 1.6, 0.3, GAFA));
  if (e === "malabares") [ROJO, TEAL, AMARILLO].forEach((c, i) => manos.push(g(an("cc-malabar", ".9s", `-${i * 0.3}s`, "linear"), r(8, -2, 1.2, 1.2, c))));
  if (e === "escribir") manos.push(r(3.4, 4.6, 10.2, 3.8, OJO), r(3.8, 5, 9.4, 3, HIERRO), r(8.1, 6.1, 0.8, 0.8, NARANJA), r(1.6, 8.2, 13.8, 0.9, GAFA), r(1.6, 8.9, 13.8, 0.3, HIERRO));
  if (e === "telefono") manos.push(r(14.4, 0.6, 1.6, 3.8, NEGRO), r(14.6, 1, 1.1, 2, "#6FB7C9"), ...[0, 1, 2].map((i) => r(17.4 + i * 1.2, -0.6, 0.7, 0.7, "var(--tinta-3)", an("cc-puntos", "1.2s", `-${1.2 - i * 0.3}s`))));
  if (e === "pesas") manos.push(g(an("cc-levantar", ".8s", "", "ease-in-out"), r(-1, 3.4, 19, 0.6, HIERRO), r(-2.4, 2.2, 1.6, 3, NEGRO), r(-3.2, 2.6, 0.8, 2.2, NEGRO), r(17.8, 2.2, 1.6, 3, NEGRO), r(19.4, 2.6, 0.8, 2.2, NEGRO)), g(an("cc-lagrima", "1.2s", "", "linear"), r(14.6, 1, 0.5, 0.8, AGUA)));
  if (e === "escanear") manos.push(r(15.6, 2.4, 2.6, 3.8, HIERRO), r(16, 2.8, 1.8, 1, SIRENA_A, an("cc-sirena", ".3s")), g(an("cc-laser", "1.4s", "", "ease-in-out"), r(-1.5, -0.3, 20, 1.1, SIRENA_A, { opacity: 0.22 }), r(-1.5, 0, 20, 0.45, SIRENA_A, { opacity: 0.9 })));
  if (e === "aplaudir")
    (
      [
        [7.4, -1.6, 0],
        [9.6, -1.6, 0.15],
        [6.2, -0.4, 0.3],
        [10.8, -0.4, 0.1],
      ] as const
    ).forEach(([x, y, d]) => manos.push(r(x, y, 0.5, 0.9, AMARILLO, an("cc-brillo", ".3s", `-${d}s`))));
  if (e === "bengala")
    manos.push(
      r(16.3, -1.2, 0.45, 5.6, HIERRO),
      ...(
        [
          [16.5, -2.4, AMARILLO, 0],
          [18, -2, BLANCO, 0.1],
          [15, -2, AMARILLO, 0.05],
          [17.6, -0.6, ORO, 0.15],
          [15.3, -0.5, BLANCO, 0.2],
          [16.5, -3.8, ORO, 0.12],
          [19, -3.2, AMARILLO, 0.07],
          [14, -3.3, BLANCO, 0.17],
        ] as const
      ).map(([x, y, c, d]) => r(x, y, 0.5, 0.5, c, { ...an("cc-chisporroteo", ".22s", `-${d}s`, "linear"), transformOrigin: "center" })),
      r(16.1, -1.9, 0.9, 0.9, "#FFF3C4"),
    );
  if (e === "brindis") manos.push(r(15.8, 0.4, 2.2, 3.4, BLANCO, { opacity: 0.55 }), r(16, 1.4, 1.8, 2.2, "#F6D77A"), r(16.7, 3.8, 0.45, 1.6, BLANCO), r(16.1, 5.3, 1.6, 0.45, BLANCO), g(an("cc-vapor", "1.1s", "", "linear"), r(16.4, 2.6, 0.3, 0.3, BLANCO)), g(an("cc-vapor", "1.1s", "-.5s", "linear"), r(17.2, 3, 0.3, 0.3, BLANCO)));
  const sinPatas = !!veh && ["avion", "bote", "cohete", "globo", "ambulancia", "helicoptero", "camilla", "nube"].includes(veh);
  const cuerpo = [
    ...capa,
    g(brazoI, ...brazo(0)),
    g(brazoD, ...brazo(15)),
    r(1.55, -0.45, 13.9, 8.9, BORDE),
    r(2, 0, 13, 8, NARANJA),
    r(2.6, 0.4, 11.2, 0.55, LUZ),
    r(2.4, 0.6, 0.55, 5, LUZ),
    r(3.3, 1, 0.6, 0.6, BRILLO),
    r(4.1, 0.95, 0.35, 0.35, BRILLO),
    r(2, 7.35, 13, 0.65, SOMBRA),
    r(14.35, 1.2, 0.65, 6.4, SOMBRA),
    r(13.4, 6.7, 0.6, 0.6, SOMBRA),
    r(6.2, 6.1, 0.45, 0.45, SOMBRA),
    r(10.6, 6.5, 0.45, 0.45, SOMBRA),
    r(8.6, 1.3, 0.4, 0.4, LUZ),
    ...ditherS,
    ...volumen,
    ...destello,
    ...mejillas,
    ...atras,
    g(ojos, ojo(4, "i"), ojo(12, "d"), ...boca),
    ...encima,
    ...manos,
    ...(sinPatas ? [] : [pata(2, 0), pata(4, 1), pata(12, 0), pata(14, 1)]),
  ];

  // Vehículos: lo que va detrás de Claude y lo que va delante
  const detras: ReactNode[] = [],
    delante: ReactNode[] = [];
  if (veh === "avion") delante.push(r(-6.4, 4.6, 27.8, 4.8, OJO), r(17.6, 0.6, 3.8, 4.6, OJO), r(-6, 5, 27, 4, CREMA), r(-6, 6, 27, 0.8, ROJO), r(-6, 7.6, 27, 0.8, ROJO), r(-7, 5.5, 1, 3, HIERRO), g({ ...an("cc-helice", ".12s"), transformOrigin: "center" }, r(-8, 2.5, 0.8, 9, HIERRO)), r(1, 9, 15, 1.5, ROJO), r(1, 9, 15, 0.5, CREMA), r(18, 1, 3, 4, CREMA), r(18, 2.4, 3, 0.8, ROJO), r(5, 10.5, 1.5, 1.5, OJO), r(12, 10.5, 1.5, 1.5, OJO));
  if (veh === "bote")
    delante.push(
      g({ ...an("cc-remo", ".9s", "", "ease-in-out"), transformOrigin: "0% 0%" }, r(15, 3, 1, 1, REMO), r(16, 4, 1, 1, REMO), r(17, 5, 1, 1, REMO), r(18, 6, 1, 1, REMO), r(19, 7, 1, 1, REMO), r(20, 8, 1.5, 2.6, REMO)),
      r(-3, 6.6, 23, 0.6, MADERA2),
      r(-3, 7.2, 23, 1.2, MADERA),
      r(-2, 8.4, 21, 1.2, MADERA2),
      r(-1, 9.6, 19, 1, MADERA),
      g(an("cc-ola", ".8s"), ...[-4, -1, 2, 5, 8, 11, 14, 17, 20].map((x) => r(x, 11, 2, 0.6, AGUA))),
    );
  if (veh === "cohete") delante.push(r(-6.4, 7.6, 24.8, 4.2, OJO), r(-6, 8, 24, 3.4, CREMA), r(-6, 9.4, 24, 0.6, GAFA), r(18, 8.3, 2.2, 2.8, ROJO), r(20.2, 9.1, 1.4, 1.2, ROJO), r(-6, 6.4, 3, 1.6, ROJO), r(-6, 11.4, 3, 1.6, ROJO), r(9, 8.6, 2, 1.6, AGUA), r(12.5, 8.6, 2, 1.6, AGUA), g({ ...an("cc-llama", ".14s"), transformOrigin: "100% 50%" }, r(-9.5, 8.6, 3.5, 2.2, AMARILLO), r(-11, 9.2, 1.6, 1, ROJO)));
  if (veh === "patineta") delante.push(r(-0.5, 10, 18, 1, MADERA), r(-1.2, 9.4, 1, 0.8, MADERA), r(17.2, 9.4, 1, 0.8, MADERA), r(2, 11, 1.5, 1.5, OJO), r(13.5, 11, 1.5, 1.5, OJO));
  if (veh === "globo") {
    detras.push(r(2.4, -6, 0.4, 7, HIERRO), r(14.2, -6, 0.4, 7, HIERRO), r(3, -20, 11, 1.4, ROJO), r(1, -18.6, 15, 10, ROJO), r(2, -8.6, 13, 1.4, ROJO), r(4, -7.2, 9, 1.4, ROJO), r(5, -20, 2, 14.2, AMARILLO), r(10, -20, 2, 14.2, AMARILLO), r(3, -18, 1, 2, BLANCO, { opacity: 0.6 }));
    delante.push(r(1, 5.4, 15, 0.8, MADERA2), r(1.4, 6.2, 14.2, 3.4, MADERA), r(1.4, 7.6, 14.2, 0.4, MADERA2));
  }
  if (veh === "ambulancia")
    delante.push(r(-6.4, 4.6, 23.8, 5.8, OJO), r(16.6, 1.6, 6.8, 8.8, OJO), r(-6, 5, 23, 5, CREMA), r(17, 2, 6, 8, CREMA), r(18, 3, 4, 2.6, AGUA), r(-6, 8.2, 29, 0.7, ROJO), r(3, 5.8, 3.6, 1, ROJO), r(4.3, 4.8, 1, 3, ROJO), r(8, 3.6, 2, 1.4, SIRENA_A, an("cc-sirena", ".4s")), r(10, 3.6, 2, 1.4, SIRENA_B, an("cc-sirena", ".4s", "-.2s")), r(-2, 9.6, 2.6, 2.6, OJO), r(15, 9.6, 2.6, 2.6, OJO), r(-1.4, 10.2, 1.4, 1.4, GAFA), r(15.6, 10.2, 1.4, 1.4, GAFA));
  if (veh === "ovni") {
    detras.push(h("rect", { key: "haz", x: 1, y: -9, width: 15, height: 20, fill: "#F2E6A0", style: an("cc-haz", "1.2s", "", "ease-in-out") }));
    delante.push(r(4, -13.6, 9, 2.8, VIDRIO), r(5, -13, 2, 0.8, BLANCO, { opacity: 0.8 }), r(-2.5, -11, 22, 2.6, GAFA), r(-1, -8.8, 19, 1, HIERRO), r(0, -10.2, 1, 0.8, AMARILLO, an("cc-sirena", ".5s")), r(8, -10.2, 1, 0.8, AMARILLO, an("cc-sirena", ".5s", "-.25s")), r(16, -10.2, 1, 0.8, AMARILLO, an("cc-sirena", ".5s")));
  }
  if (veh === "helicoptero") {
    delante.push(...contorno([[-4, 5, 22, 5.4, CREMA], [17, 6.2, 9, 1.6, CREMA]]), r(-4, 8.6, 22, 0.7, ROJO), r(1, 6.2, 3, 1, ROJO), r(2, 5.7, 1, 2, ROJO), r(-3.4, 5.6, 3.4, 2.2, AGUA), r(26, 4.2, 1, 5, HIERRO, { ...an("cc-rotor", ".12s"), transformOrigin: "50% 50%" }), r(-2, 12, 18, 0.7, HIERRO), r(1, 10.4, 0.6, 1.6, HIERRO), r(12, 10.4, 0.6, 1.6, HIERRO));
    detras.push(r(8, -6.4, 1, 6, HIERRO), g({ ...an("cc-rotor", ".14s"), transformOrigin: "50% 50%" }, r(-7, -7, 31, 0.8, HIERRO)), r(7.4, -7.4, 2.2, 1.4, OJO));
  }
  if (veh === "camilla") {
    delante.push(...contorno([[-3, 7.6, 23, 1.8, BLANCO]]), r(-3, 9.8, 23, 0.6, HIERRO), r(-1, 10.4, 0.6, 2.4, HIERRO), r(17.4, 10.4, 0.6, 2.4, HIERRO), r(-1.5, 12.6, 1.6, 1.6, OJO), r(16.9, 12.6, 1.6, 1.6, OJO), r(-3, 6.2, 0.6, 1.4, HIERRO), r(19.4, 6.2, 0.6, 1.4, HIERRO));
    detras.push(r(22.6, -3, 0.5, 15.8, GAFA), r(21.2, -4.6, 2.4, 3, VIDRIO), r(21.2, -4.6, 2.4, 0.6, GAFA), r(22.6, -1.6, 0.3, 3, AGUA), r(22, 12.8, 1.8, 0.5, GAFA));
  }
  if (veh === "nube")
    delante.push(
      ...contorno([[-3, 7.4, 23, 3.2, BLANCO], [-1, 6, 6, 2, BLANCO], [5, 5.4, 7, 2.4, BLANCO], [12, 6, 6, 2, BLANCO]]),
      r(-2, 9.4, 21, 0.5, "#E3E8EC"),
      g(an("cc-lagrima", ".8s", "", "linear"), r(2, 11.4, 0.4, 0.9, AGUA)),
      g(an("cc-lagrima", ".8s", "-.3s", "linear"), r(8, 11.4, 0.4, 0.9, AGUA)),
      g(an("cc-lagrima", ".8s", "-.55s", "linear"), r(14, 11.4, 0.4, 0.9, AGUA)),
    );
  if (veh === "escoba") delante.push(r(-6, 9, 25, 0.9, MADERA), r(-10, 7.8, 4.2, 3.4, ORO2), r(-10, 8.4, 4.2, 0.4, MADERA2), r(-10, 9.8, 4.2, 0.4, MADERA2), r(-6.2, 8.4, 1, 2.2, ROJO));
  if (veh === "paraguas") detras.push(r(4, -12, 9, 1.2, ROJO), r(1, -10.8, 15, 1.4, ROJO), r(-1, -9.4, 19, 1.6, ROJO), r(-1, -7.8, 2, 0.6, ROJO), r(8, -7.8, 1, 0.6, ROJO), r(16, -7.8, 2, 0.6, ROJO), r(4, -10.8, 2, 3, "#E9A58F"), r(11, -10.8, 2, 3, "#E9A58F"), r(8.2, -7.8, 0.7, 5.8, OJO), r(8.2, -13, 0.7, 1, OJO));

  const alto: number = ("top" in ACCESORIOS[acc] ? (ACCESORIOS[acc] as { top: number }).top : 0) || -3;
  const extras: ReactNode[] = [];
  const top = alto - 1.5;
  const pop: CSSProperties = { ...an("cc-pop", ".45s", "", "ease-out"), animationIterationCount: 1, transformOrigin: "50% 100%" };
  const emote = (hijos: ReactNode[]) =>
    extras.push(g(pop, g(an("cc-flota", "1.2s", "", "ease-in-out"), r(14.8, top - 3.6, 4.4, 4, OJO), r(15.2, top - 3.2, 3.6, 3.2, BLANCO), r(15.4, top - 0.4, 1, 1, OJO), r(15.6, top - 0.6, 0.6, 0.6, BLANCO), ...hijos)));
  if (e === "sorpresa") emote([r(16.7, top - 2.8, 0.6, 1.6, ROJO), r(16.7, top - 1, 0.6, 0.5, ROJO)]);
  if (e === "duda") emote([r(16.2, top - 2.8, 1.6, 0.5, AZUL), r(17.4, top - 2.4, 0.5, 0.7, AZUL), r(16.8, top - 1.8, 0.6, 0.6, AZUL), r(16.8, top - 0.9, 0.6, 0.45, AZUL)]);
  if (e === "amor") emote([r(15.9, top - 2.6, 0.9, 0.9, ROJO), r(17.2, top - 2.6, 0.9, 0.9, ROJO), r(15.9, top - 1.9, 2.2, 0.8, ROJO), r(16.4, top - 1.2, 1.2, 0.6, ROJO)]);
  if (e === "idea")
    extras.push(
      g(
        pop,
        g(
          an("cc-flota", "1.2s", "", "ease-in-out"),
          r(7.4, top - 3.8, 2.6, 2.4, AMARILLO),
          r(7, top - 3.4, 0.4, 1.6, AMARILLO),
          r(10, top - 3.4, 0.4, 1.6, AMARILLO),
          r(7.8, top - 1.4, 1.8, 0.6, GAFA),
          r(8, top - 0.8, 1.4, 0.4, HIERRO),
          r(7.8, top - 3.4, 0.5, 0.5, BLANCO),
          r(5.4, top - 3, 0.9, 0.4, AMARILLO, an("cc-brillo", "1s")),
          r(11.1, top - 3, 0.9, 0.4, AMARILLO, an("cc-brillo", "1s", "-.5s")),
          r(8.5, top - 5.2, 0.4, 0.9, AMARILLO, an("cc-brillo", "1s", "-.25s")),
        ),
      ),
    );
  if (e === "meditar") extras.push(h("rect", { key: "aura", x: -0.6, y: alto + 1.4, width: 18.2, height: 12 - alto, rx: 4, fill: "none", stroke: AMARILLO, strokeWidth: 0.4, style: an("cc-aura", "2.6s", "", "ease-in-out") }));
  if (e === "celebrar")
    (
      [
        [-1, ROJO, 0], [2, TEAL, 0.5], [5, AMARILLO, 0.2], [8, AZUL, 0.9], [11, ROJO, 0.35], [14, AMARILLO, 1.1], [17, TEAL, 0.7], [19, MORADO, 0.15], [0, AZUL, 1.3], [12, TEAL, 1.5],
      ] as const
    ).forEach(([x, c, d], i) => extras.push(g(an("cc-confeti", "1.6s", `-${d}s`, "linear"), r(x, alto - 1 + (i % 3), 0.9, 0.5, c))));
  if (e === "brillar")
    (
      [
        [-1, 1, 0], [17, 0, 0.4], [16, 7, 0.8], [0, 8, 1.2], [8, top - 1, 0.6],
      ] as const
    ).forEach(([x, y, d]) => extras.push(g({ ...an("cc-estrella", "1.6s", `-${d}s`, "ease-in-out"), transformOrigin: "center" }, r(x, y - 0.6, 0.5, 1.7, AMARILLO), r(x - 0.6, y, 1.7, 0.5, AMARILLO), r(x, y, 0.5, 0.5, BLANCO))));
  if (!veh && e !== "caer")
    extras.unshift(
      lite
        ? r(2.5, 10.35, 12, 0.55, "rgba(32,40,38,.13)")
        : h("ellipse", {
            key: "piso", cx: 8.5, cy: 10.5, rx: 8, ry: 1.3, fill: `url(#${gid}p)`, shapeRendering: "auto",
            style: e === "salto" || e === "celebrar" ? { ...an("cc-sombra", e === "salto" ? ".9s" : ".8s", "", "cubic-bezier(.3,0,.3,1)"), transformOrigin: "center", transformBox: "fill-box" } : undefined,
          }),
    );
  if (e === "pensando") [6, 8, 10].forEach((x, i) => extras.push(r(x, alto + 0.5, 1, 1, NARANJA, an("cc-puntos", "1.2s", `-${1.2 - i * 0.3}s`))));
  if (e === "dormido") [0, 1].forEach((i) => extras.push(g({ ...an("cc-z", "2.4s", `-${i * 1.2}s`, "linear"), fill: "var(--tinta-3)" }, r(15, -2, 2, 0.5, null), r(16, -1.5, 0.5, 0.5, null), r(15.5, -1, 0.5, 0.5, null), r(15, -0.5, 2, 0.5, null))));

  let vb = [-1, Math.min(-3, alto), 19, 13 - (Math.min(-3, alto) + 3)];
  if (e === "cafe") vb = [vb[0]!, vb[1]!, 22, vb[3]!];
  const vv = veh ? (VEHICULOS[veh] as { vb?: readonly number[] }).vb : undefined;
  if (vv) vb = [vv[0]!, Math.min(vv[1]!, alto), vv[2]!, vv[3]! + (vv[1]! - Math.min(vv[1]!, alto))];
  const [x0, y0, w0, h0] = vb as [number, number, number, number];
  const s = ancho / 19;
  const balanceo = veh === "globo" || veh === "paraguas" ? { ...an("cc-vaiven", "2.4s", "", "ease-in-out"), transformOrigin: "50% 0%" } : undefined;
  const inclinar: CSSProperties | undefined = lite || veh ? undefined : { transform: "rotate(var(--cc-lean,0deg))", transformOrigin: "50% 100%", transformBox: "fill-box", transition: "transform .45s cubic-bezier(.3,1.5,.5,1)" };
  return h(
    "svg",
    {
      className: lite ? "cc cc-lite" : "cc",
      "data-cc-ojos": lite ? undefined : "1",
      viewBox: vb.join(" "),
      width: w0 * s,
      height: h0 * s,
      shapeRendering: "crispEdges",
      "aria-hidden": true,
      style: { display: "block", overflow: "visible", marginLeft: (x0 + 1) * s, marginTop: (y0 + 3) * s, marginRight: -(w0 - 19 + x0 + 1) * s, marginBottom: -(h0 - 13 + y0 + 3) * s },
    },
    defs,
    h("g", { style: balanceo }, ...detras, h("g", { style: inclinar }, h("g", { style: TODO[e] || TODO.quieto }, ...cuerpo)), ...delante),
    ...extras,
  );
}

type Props = {
  estado?: EstadoMascota;
  /** Ancho de la rejilla base (19 unidades) en px. */
  ancho: number;
  accesorio?: Accesorio;
  vehiculo?: Vehiculo | null;
  lite?: boolean;
  /** El muñeco protagonista (barra, panel): lleva destello cada tanto. */
  principal?: boolean;
};

/** El muñeco. Ocupa una caja de `ancho` × `ancho·13/19` px (la ropa y los vehículos sobresalen sin mover nada). */
export function Mascota({ estado = "quieto", ancho, accesorio, vehiculo, lite, principal }: Props) {
  const [id] = useState(() => ++uid);
  useEffect(() => {
    if (!lite) seguirCursor();
  }, [lite]);
  return dibujar(estado, ancho, { accesorio, vehiculo, lite, principal }, id);
}
