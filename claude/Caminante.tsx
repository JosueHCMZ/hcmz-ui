"use client";

import { forwardRef, useImperativeHandle, useRef, useState, type ComponentType } from "react";
import type { Animador } from "./pantalla";

/* El muñeco que CAMINA por la página hasta el elemento que Claude va a usar (fase 1). Es el mismo «caminar» del viaje al
   módulo del portal (components/claude/vivo.tsx: estado «correr», paso con rebote, inclinación según la velocidad), en
   chiquito: se para al lado del elemento y lo «toca» (gesto). Posición fija en la ventana (las coordenadas son las de
   getBoundingClientRect después del scroll). Con prefers-reduced-motion no camina: solo queda el halo del elemento.
   Recibe el componente Mascota (el del paquete en los módulos, el suyo en el portal). */

type PropsMascota = { estado?: string; ancho: number; lite?: boolean };
export type CaminanteRef = Animador & { volver: () => Promise<void>; ocultar: () => void };

const ANCHO = 34;
const ALTO = Math.round((ANCHO * 10) / 17) + 2;
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const facil = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

function animar(ms: number, f: (t: number, transcurrido: number) => void): Promise<void> {
  return new Promise((ok) => {
    const t0 = performance.now();
    const paso = (ahora: number) => {
      const e = Math.min(ms, ahora - t0);
      f(e / ms, e);
      if (e < ms) requestAnimationFrame(paso);
      else ok();
    };
    requestAnimationFrame(paso);
  });
}

export const Caminante = forwardRef<CaminanteRef, { Mascota: ComponentType<PropsMascota>; desde?: () => DOMRect | null }>(function Caminante({ Mascota, desde }, ref) {
  const [estado, setEstado] = useState("quieto");
  const [visible, setVisible] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const pos = useRef<{ x: number; y: number } | null>(null);
  const dir = useRef(1);

  const poner = (x: number, y: number, rot = 0, sx = 1, sy = 1) => {
    pos.current = { x, y };
    const c = caja.current;
    if (c) c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${(dir.current * sx).toFixed(3)},${sy.toFixed(3)})`;
  };

  const inicio = () => {
    const r = desde?.();
    return r ? { x: r.left + r.width / 2 - ANCHO / 2, y: r.top + r.height / 2 - ALTO / 2 } : { x: innerWidth - 80, y: innerHeight - 80 };
  };

  async function caminar(meta: { x: number; y: number }) {
    if (!pos.current) {
      const i = inicio();
      setVisible(true);
      for (let n = 0; n < 25 && !caja.current; n++) await dormir(16);
      poner(i.x, i.y);
    }
    const de = pos.current!;
    const dist = Math.hypot(meta.x - de.x, meta.y - de.y);
    if (dist < 4) return;
    dir.current = meta.x >= de.x ? 1 : -1;
    setEstado("correr");
    const dur = Math.max(380, Math.min(1500, dist / 0.55));
    await animar(dur, (t, ms) => {
      const k = facil(t);
      const paso = -Math.abs(Math.sin(ms / 95)) * 3;
      const vel = Math.min(9, (dist / dur) * 12);
      poner(de.x + (meta.x - de.x) * k, de.y + (meta.y - de.y) * k + paso, vel * dir.current * (1 - t), 1 + Math.abs(paso) * 0.012, 1 - Math.abs(paso) * 0.01);
    });
    poner(meta.x, meta.y);
    setEstado("quieto");
  }

  useImperativeHandle(ref, () => ({
    async ir(el: Element) {
      if (sinMovimiento()) return;
      const r = el.getBoundingClientRect();
      // Se para a la izquierda del elemento (o a la derecha si no cabe), apoyado en su borde de abajo.
      const izq = r.left - ANCHO - 6 > 8;
      const x = izq ? r.left - ANCHO - 6 : Math.min(innerWidth - ANCHO - 8, r.right + 6);
      const y = Math.max(8, Math.min(innerHeight - ALTO - 8, r.bottom - ALTO));
      await caminar({ x, y });
      dir.current = izq ? 1 : -1;
      if (pos.current) poner(pos.current.x, pos.current.y);
    },
    async tocar() {
      if (sinMovimiento() || !pos.current) return;
      const { x, y } = pos.current;
      setEstado("salto");
      await animar(260, (t) => poner(x + Math.sin(t * Math.PI) * 6 * dir.current, y - Math.sin(t * Math.PI) * 3, Math.sin(t * Math.PI) * 10 * dir.current));
      setEstado("contento");
      await dormir(260);
      setEstado("quieto");
    },
    async volver() {
      if (!pos.current) return;
      if (!sinMovimiento()) {
        await caminar(inicio());
        await animar(180, (t) => {
          if (caja.current) caja.current.style.opacity = String(1 - t);
        });
      }
      setVisible(false);
      pos.current = null;
      if (caja.current) caja.current.style.opacity = "";
    },
    ocultar() {
      setVisible(false);
      pos.current = null;
    },
  }));

  if (!visible) return null;
  return (
    <div ref={caja} data-cc-panel aria-hidden="true" style={{ position: "fixed", left: 0, top: 0, zIndex: 96, pointerEvents: "none", willChange: "transform", width: ANCHO, transformOrigin: "50% 100%" }}>
      <Mascota estado={estado} ancho={ANCHO} />
    </div>
  );
});
