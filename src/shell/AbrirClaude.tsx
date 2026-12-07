"use client";

import { useState, type ComponentType, type ReactNode } from "react";

type Datos = { modulo: string; seccion?: string; urlPortal: string };
type Panel = ComponentType<Datos & { alCerrar: () => void }>;

/* La ÚNICA pieza de cliente del botón de Claude: al tocarlo baja el panel con import() (claude/Panel.tsx). Sin JS, el
   <a> lleva al portal (?claude=<id>). Etiquetas y clases llegan del servidor: el botón pesa ~0,3 KB en la carga inicial. */
export function AbrirClaude({ d, children, ...a }: { d: Datos; href: string; className: string; title: string; "aria-label": string; children: ReactNode }) {
  const [P, setP] = useState<Panel | null>(null);
  return (
    <>
      <a
        {...a}
        aria-expanded={!!P}
        onClick={(e) => {
          e.preventDefault();
          if (P) setP(null);
          else void import("../../claude/Panel").then((m) => setP(() => m.PanelClaude));
        }}
      >
        {children}
      </a>
      {P && <P {...d} alCerrar={() => setP(null)} />}
    </>
  );
}
