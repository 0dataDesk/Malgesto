# Mezcla (biblioteca de WaveFactory)

Memoria de mezcla: **artista > canción > pista > cadena > plug**, con el valor de cada control. Vista `/mezcla` (botón Mezcla), solo consulta: se captura desde las conversaciones de Cosmo (Supabase con RLS activa y sin políticas; la app lee con service role en `lib/mezclaData.ts`).

## Tablas (`malgesto_app`)
- `mezcla_artistas` (por banda), `mezcla_canciones`, `mezcla_pistas` (`tipo`: pista/bus/retorno; `bus_id` anida pistas en un bus; `color`, `paneo`, `notas`).
- `plugs_catalogo`: un plug una sola vez, con `origen` (live, izotope, arturia, otro), `tipo`, `descripcion` y `controles` jsonb (ficha general del plug, por llenar).
- `mezcla_cadena`: eslabón de una pista (`orden`, `activo`, `plug_id`, `valores` jsonb `[{control, valor, nota}]`, `notas`). Agregar campos no pide migración.

## Vista
- **Cadenas:** toca una pista y ves su cadena; varias a la vez, lado a lado.
- **Comparar por plug:** elige un plug (p. ej. Gate) y ves el mismo control de todas las pistas en columnas.
- **Mapa de frecuencias** (solo canciones con mapa, hoy Min III): la mesa por bus sobre las 4 bandas de Tonal Balance Control (vista Broad), con qué mirar en TBC e Insight, y una vista por plug (EQ, compresión, Gate, Transient/Sculptor/Exciter, Relay y RX, paneo y envíos). Es una página HTML en `lib/mezcla/mapaMinIII.ts`, servida en `/mezcla/mapa/[cancion]` (con sesión) y mostrada en un marco; el registro de canciones con mapa está en `lib/mezcla/mapas.ts`.

## Pendiente
Pasar la documentación general de plugs (`musica/instrumentos/*.md` de Cosmos) a `plugs_catalogo.controles` para no tenerla en dos lugares.

## Campos de `valores` (jsonb de `mezcla_cadena`)
Cada elemento: `seccion`, `control`, `valor`, `tipo` y, opcionales, `estado` (`ok` o `revisar`), `auditoria`, `nota`, `opciones`, `sugerido`.
- **Tipos:** `boton` (encendido o apagado), `lista` (menú), `perilla`, `valor`, `grupo` (botones excluyentes con `opciones`) y `banda` (EQ Eight: `activa`, `curva`, `freq`, `gain`, `q`).
- La vista agrupa por `seccion`, dibuja la curva de cada banda del EQ y muestra cada plug como acordeón cerrado.
- `mezcla_pistas.envios`: `[{retorno, nivel}]`; un solo elemento con retorno «Ninguno» = confirmado sin envíos. `tipo` de pista: `pista`, `bus` o `retorno`; `bus_id` anida pistas (sub-buses incluidos).

## Contenido
Canción «Un humano + turbo» (Min III): 27 pistas y 81 plugs (batería, bajo, guitarras con sub-buses Clean y GSolo, teclado, voz y coro, ambiente y retornos A Reverb y B Slapback). Para retomar: `orbita/encargos/retomar-mezcla-min-iii.md` del repo Cosmos.
