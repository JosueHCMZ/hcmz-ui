"use client";

import { useCallback, useTransition } from "react";
import { avisarSinConexion, esFalloDeRed } from "./sin-conexion";

/* Un corte de internet justo al guardar NO debe tumbar la pantalla. Con `useTransition` de React, si la acción falla el
   error sube hasta error.tsx y la persona pierde lo que tenía en pantalla. `useTransicion` se usa igual, pero un fallo
   de RED se queda en un aviso pequeño; cualquier otro error sigue su camino normal (es un bug y tiene que verse).
   Sin más imports a propósito: Next repite este archivo en cada ruta que lo usa. Entrada propia: `@j3ehcmz/ui/conexion`. */

type Accion = () => void | Promise<unknown>;

/**
 * Igual que `useTransition`, a prueba de cortes de conexión.
 *
 * `const [pendiente, comenzar] = useTransicion();`
 * `comenzar(async () => { await guardar(); }, () => setValor(anterior));`
 *
 * El segundo argumento corre solo si se cortó la conexión: úsalo para regresar lo que la pantalla ya había cambiado
 * antes de guardar, para no mostrar como guardado algo que quizá no se guardó.
 */
export function useTransicion(): [boolean, (accion: Accion, alCortarse?: () => void) => void] {
  const [pendiente, iniciar] = useTransition();
  const comenzar = useCallback((accion: Accion, alCortarse?: () => void) => {
    iniciar(async () => {
      try {
        await accion();
      } catch (e) {
        if (!esFalloDeRed(e)) throw e;
        alCortarse?.();
        avisarSinConexion();
      }
    });
  }, []);
  return [pendiente, comenzar];
}
