import { ejecutar, type Animador, type Reanudar } from "./pantalla";

/* Bucle del NAVEGADOR para las herramientas de pantalla (lo usan el panel embebido de los módulos y el panel del portal).
   El servidor responde { pendiente_cliente, continuar }; acá se ejecuta cada acción (con el muñeco caminando), se juntan
   los tool_result y se vuelve a llamar con el MISMO historial + continuar + resultados, hasta que llega la respuesta
   final. «Detener» corta el bucle (no se vuelve a llamar). Tarjetas y fuentes de las vueltas intermedias se suman. */

type Pendiente = { id: string; nombre: string; input: unknown };
type ConPantalla = { texto: string; tarjetas: { id: string }[]; fuentes: string[]; archivos?: { id: string }[]; pendiente_cliente?: Pendiente[]; continuar?: string };
export type ResultadoNavegador = { id: string; texto: string; error?: boolean };

export const MAX_VUELTAS_NAVEGADOR = 16;

export async function seguirConPantalla<R extends ConPantalla>(p: {
  primera: R;
  seguir: (continuar: string, resultados: ResultadoNavegador[]) => Promise<R>;
  animador: Animador;
  detenido: () => boolean;
  /** true al empezar a actuar en la página, false al terminar */
  actuando: (si: boolean) => void;
  reanudar?: (continuar: string, hechos: ResultadoNavegador[], actual: Pendiente, resto: Pendiente[], ruta: string) => void;
}): Promise<R & { detenido?: boolean }> {
  let r = p.primera;
  const tarjetas = [...r.tarjetas];
  const fuentes = [...r.fuentes];
  const archivos = [...(r.archivos ?? [])];
  let vueltas = 0;
  try {
    while (r.pendiente_cliente?.length && r.continuar && vueltas++ < MAX_VUELTAS_NAVEGADOR) {
      p.actuando(true);
      const hechos: ResultadoNavegador[] = [];
      const lista = r.pendiente_cliente;
      for (let i = 0; i < lista.length; i++) {
        const u = lista[i]!;
        if (p.detenido()) return { ...r, texto: "Listo, me detuve. Lo que ya hice en la página queda como está.", tarjetas, fuentes, ...(archivos.length ? { archivos: archivos as R["archivos"] } : {}), pendiente_cliente: undefined, continuar: undefined, detenido: true };
        const continuar = r.continuar;
        const reanudar: Reanudar | undefined = p.reanudar ? (ruta) => p.reanudar!(continuar, hechos, u, lista.slice(i + 1), ruta) : undefined;
        const res = await ejecutar(u.nombre, (u.input ?? {}) as Record<string, unknown>, p.animador, reanudar);
        hechos.push({ id: u.id, ...res });
      }
      if (p.detenido()) return { ...r, texto: "Listo, me detuve. Lo que ya hice en la página queda como está.", tarjetas, fuentes, ...(archivos.length ? { archivos: archivos as R["archivos"] } : {}), pendiente_cliente: undefined, continuar: undefined, detenido: true };
      r = await p.seguir(r.continuar, hechos);
      tarjetas.push(...r.tarjetas.filter((t) => !tarjetas.some((x) => x.id === t.id)));
      fuentes.push(...r.fuentes.filter((f) => !fuentes.includes(f)));
      archivos.push(...(r.archivos ?? []).filter((a) => !archivos.some((x) => x.id === a.id)));
    }
  } finally {
    p.actuando(false);
  }
  return { ...r, tarjetas: tarjetas as R["tarjetas"], fuentes, ...(archivos.length ? { archivos: archivos as R["archivos"] } : {}), pendiente_cliente: undefined, continuar: undefined };
}
