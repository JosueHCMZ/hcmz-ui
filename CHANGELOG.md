# Cambios de @j3ehcmz/ui

## 0.5.6 — 22-dic-2026

- **`useTransicion`**: se usa igual que `useTransition`, pero si se corta el internet al guardar sale un aviso pequeño
  («Sin conexión…») en vez de cambiar toda la pantalla a «Algo falló». Acepta qué regresar si se cortó. Los demás
  errores siguen subiendo a `error.tsx`.
- `avisarSinConexion()` y `esFalloDeRed()` para acciones con `fetch` fuera de una transición. Los módulos que no lo usan
  no cargan ni un byte más.
- Si falta un pedazo de código porque se cortó el internet, la página ya no se recarga sola en ese momento (quedaba la
  pantalla de error del navegador): espera a que vuelva la conexión.
- `Segmentado`: en teléfonos angostos se desliza dentro de su caja en vez de ensanchar la página.

## 0.5.5 — 12-dic-2026

- Fuentes más livianas, mismo dibujo: Sora y IBM Plex Sans recortadas al rango de grosores que declara `fuentes.css`
  (Sora 300–600, Plex 400–600; antes traían 100–800 y 100–700) y sin los rasgos de fracciones que nadie usa.
  Sora 33 → 28 KB y Plex 40 → 24 KB (−21 KB en la primera visita de CADA módulo: cada subdominio baja las suyas).
  Contornos comparados contra la original en cada grosor usado: diferencia máxima < 1/1000 em (redondeo).

## 0.5.4 — 12-dic-2026

- Pestaña vieja tras un despliegue (ChunkLoadError, «Server Action … was not found»): `ReportarErrores` reporta el
  error y recarga la página UNA vez (máximo una por minuto) para traer la versión nueva.

## 0.5.3 — 8-dic-2026

- Panel de Claude en los módulos: a los 12 s avisa «Sigo en eso…» y, si a los 135 s no llegó respuesta, corta y lo dice
  (antes esperaba sin límite).
- Se publica solo desde GitHub Actions al subir la etiqueta (`.github/workflows/publicar.yml`).

## 0.5.2 — 8-dic-2026

- `llenar_formulario` comprueba al final que cada campo conserve lo escrito: si la página redibujó y lo perdió, lo reporta
  como no llenado en vez de darlo por hecho.

## 0.5.1 — 8-dic-2026

- **Archivos en el panel de los módulos**: lo que Claude genera (Excel, PDF, Word) se ve como tarjeta de descarga, igual
  que en el portal, y se juntan los de todas las vueltas cuando Claude maneja la página. El panel manda `archivos: true`
  para que el portal deje de agregar el enlace de texto que usaba como parche.
- La tarjeta de confirmación conoce las clases nuevas: `modulo_cambio` (cambio en un módulo, con sus datos),
  `escaneo`, `compartir` y `correo` (borrador). Antes salían como «Confirmar / Cambio» sin detalle.

## 0.5.0 — 7-dic-2026

- **Claude y el navegador de la persona** (`claude-pantalla`, versión 2; el panel manda `pantalla: 2` y el portal recién
  ahí ofrece estas herramientas, así un módulo con el paquete viejo sigue igual):
  - `copiar_al_portapapeles`: deja un texto listo para pegar (tablas con tabulador: pegan bien en Excel).
  - `imprimir`: abre el diálogo de imprimir de la página (el panel no sale en el papel) o de un PDF de Claude
    (solo en el portal, que es donde viven los archivos).
  - `leer_formulario` + `llenar_formulario`: Claude LLENA y la persona GUARDA. Solo escribe en campos de un `<form>`
    que tiene su botón de guardar a la vista; nunca contraseñas, códigos, tarjetas, archivos, ocultos ni bloqueados.
    Un campo suelto (puede guardarse solo al cambiar) se rechaza. Marcas del módulo: `data-claude="llenar"` en un
    contenedor lo permite igual; `data-claude="no"` lo prohíbe. Guardar sigue prohibido (`tocar` lo rechaza).
- La etiqueta de un `<select>` dentro de su `<label>` ya no arrastra el texto de las opciones.
- Nuevo export `VERSION_PANTALLA` (quien arma su propio pedido, como el panel del portal, manda `pantalla: VERSION_PANTALLA`).

## 0.4.0 — 7-dic-2026

- **Claude dentro del módulo**: el botón «Preguntale a Claude» ya no lleva al portal; abre el panel embebido (mismo diseño
  que el del portal: flotante abajo a la derecha, pantalla completa en el teléfono; mascota, tarjetas, fuentes y toast).
  El panel (`claude/`) se baja con `import()` SOLO al tocar el botón (empieza con el cursor encima): la carga inicial
  suma únicamente el componente de cliente del botón (`AbrirClaude`). Sin JS, el `<a>` sigue yendo a `?claude=<id>`.
- El módulo tiene que montar la ruta (una línea):
  `app/api/portal/claude/chat/route.ts` → `export const POST = rutaClaude({ modulo: "<id>", correo })` de
  `@j3ehcmz/ui/claude-servidor`. Reenvía por la red interna a `http://coolify-proxy/api/claude/desde-modulo`
  (Host portal.hcmz.online) con `PORTAL_CLAUDE_SECRET` y el correo ya validado. Sin la variable responde «sin configurar».
- **Claude maneja la página** (`@j3ehcmz/ui/claude-pantalla`): leer_pantalla, desplazar, tocar, escribir_en_filtro,
  elegir, ir_a, resaltar, tabla_en_pantalla. El muñeco camina hasta el elemento (`claude-caminante`), halo #D77757,
  barra «Claude está usando la página · Detener». Sin animación con `prefers-reduced-motion`.
  Nunca toca: submit de formularios que no son de búsqueda; textos/aria con guardar, eliminar, borrar, enviar,
  confirmar, aprobar, rechazar, anular, pagar, cerrar sesión, salir, subir, importar; campos que no son de búsqueda o
  filtro. Marcas para el módulo: `data-claude="no"` (Claude nunca lo toca) y `data-claude="ok"` (sí puede, p. ej. un
  «Enviar búsqueda» o un select de filtro dentro de un form).
- `ir_a` navega con el enlace de la página o con el router de Next (sin recargar); si tiene que recargar, el pedido
  sigue cuando la persona vuelve a abrir a Claude.
- Conversación guardada en el navegador por persona y módulo (`localStorage` «hcmz-claude:<módulo>»).
- `Shell`: el monograma usa el PNG de `public/marca/` sin `/_next/image` (`unoptimized`, sin `priority`): era una
  petición DYNAMIC de 250–350 ms en Cloudflare que competía con el CSS.
- Nuevos exports: `@j3ehcmz/ui/claude-servidor`, `claude-pantalla`, `claude-bucle`, `claude-caminante`.

## 0.3.1 — 6-dic-2026

- El muñeco del botón de Claude pasa del SVG inline a la utilidad CSS `muneco-claude` (data URI en estilos.css): en módulos
  con barra de cliente (Nómina, Resultados) el SVG sumaba +0,5 KB de JS; ahora solo pesa el `<a>`.

## 0.3.0 — 6-dic-2026

- `Shell`: prop opcional `claude={{ modulo, seccion? }}` → botón «Preguntale a Claude» (handoff Portal Claude §2.5) después de `extras`
  en escritorio (34×34, borde sutil, radio 9, muñeco quieto de 16 px sobre cuadrado `--tinta` de 24 px) y antes del tema en móvil (44×44).
  Es un `<a>` sin JS a `https://portal.hcmz.online/?claude=<id>[&seccion=<texto>]` en la misma pestaña; el portal abre su panel con ese
  `moduloActual`. Sin la prop no cambia nada. Ids `whatsapp*` se ignoran siempre.
- Nuevos exports: `BotonClaude`, `urlClaude`, `ClaudeModulo`.

## 0.2.1 — 27-nov-2026

- Medición de rendimiento: cada carga manda también su desglose (`antes` = redirecciones/caché, `dns`, `conexion`, `tls`, `espera`, `bajada`, `proto`) y `via` («local» si Traefik marcó `Server-Timing: hcmz`, si no «internet»). Los módulos deben tener `lib/registro-errores.ts` de la plantilla del 27-nov para reenviarlos; con la versión vieja se ignoran (nada se rompe).

## 0.2.0 — 8-nov-2026

Piezas que el inventario encontró copiadas en 3 o más módulos. **Retrocompatible**: todo lo que existía en 0.1.x
se dibuja y se comporta igual (comprobado con render en servidor y con `tsc` de ideas-hcmz contra el paquete local).

### Cambiado (solo agregados opcionales)
- `Icono` (`@j3ehcmz/ui/iconos`): acepta `size` / `stroke` como alias de `tamano` / `trazo`; `tamano` acepta cualquier número.
- `Vacio`: `icono` acepta componente, elemento o nombre; nuevas props `tipo` («vacio», «sin-datos», «caido», «sin-coincidencias»: ponen el ícono por omisión; «caido» va en rojo con role="alert"), `accion` (botón o enlace), `marco` (caja con borde) y `className`.
- `ChipEstado`: `icono` acepta nombre o elemento; `tamano="chica"` (20 px, para tablas); `className`.
- `Dialogo`: `accion` / `onAccion` opcionales y `pie?: ReactNode`. Sin `accion` funciona como modal genérico (botón Cerrar arriba, foco entra y regresa). Con `accion`, idéntico a 0.1.x.
- `Segmentado`: opciones con `href` → se dibuja como navegación con enlaces de next/link y `aria-current`; `elegir` pasa a opcional (sigue funcionando igual).
- `Shell`: `accionesMovil?: ReactNode` (acciones DENTRO de la barra móvil, antes del tema) y `extrasEnMovil?: boolean` (repetir `extras` ahí). Por omisión la barra móvil queda igual que antes.

### Nuevo
- `Modal` (alias de Dialogo genérico: `titulo`, `abierto`, `alCerrar`, `ancho=440`, `pie`, `children`).
- `CLASES_TONO`, `COLOR_TONO`, `GLIFO_TONO` (mapas por estado).
- `NavModulo` (variantes «barra», «banda», «inferior-movil»), `EncabezadoPagina`, `Panel`, `Tabla` + `TH`/`TD`/`TR`, `Kpi`, `Aviso`,
  `CampoBusqueda`, `Interruptor`, `BotonCopiar`, `ToastProvider` + `useToast`, `Esqueleto`, `FilaEsqueleto`.
- Tiempo: `Hace`, `Frescura`, `useAhora` (null en servidor, pausado con la pestaña oculta) y las puras `hace`, `duracion`, `aMs`, `fechaCorta`, `fechaHora`.
- `@j3ehcmz/ui/texto`: `sinAcentos`, `normalizar`, `iniciales`.
- Íconos por nombre en los componentes: juego base `GLIFOS_BASE` (25 glifos de estados/vacíos, ~2 KB gzip). El registro
  completo (319, ~32 KB gzip) sigue aparte en `@j3ehcmz/ui/iconos`.
- `bun test tests` (pruebas de hace/duracion/sinAcentos/iniciales) y `demo/Catalogo.tsx` (no se publica).

## 0.1.2 — 8-nov-2026
- Renombrado a `@j3ehcmz/ui` (org de npm j3ehcmz).

## 0.1.0 — 4-nov-2026
- Tokens, tema Tailwind v4, fuentes locales, Shell/barra, componentes e íconos.
