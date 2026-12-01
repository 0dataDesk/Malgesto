# Mezcla (biblioteca de WaveFactory)

Memoria de mezcla: **artista > canción > pista > cadena > plug**, con el valor de cada control. Vista `/mezcla` (botón Mezcla), solo consulta: se captura desde las conversaciones de Cosmo (Supabase con RLS activa y sin políticas; la app lee con service role en `lib/mezclaData.ts`).

## Tablas (`malgesto_app`)
- `mezcla_artistas` (por banda), `mezcla_canciones`, `mezcla_pistas` (`tipo`: pista/bus/retorno; `bus_id` anida pistas en un bus; `color`, `paneo`, `notas`).
- `plugs_catalogo`: un plug una sola vez, con `origen` (live, izotope, arturia, otro), `tipo`, `descripcion` y `controles` jsonb (ficha general del plug, por llenar).
- `mezcla_cadena`: eslabón de una pista (`orden`, `activo`, `plug_id`, `valores` jsonb `[{control, valor, nota}]`, `notas`). Agregar campos no pide migración.

## Vista
- **Cadenas:** toca una pista y ves su cadena; varias a la vez, lado a lado.
- **Comparar por plug:** elige un plug (p. ej. Gate) y ves el mismo control de todas las pistas en columnas.

## Pendiente
Pasar la documentación general de plugs (`musica/instrumentos/*.md` de Cosmos) a `plugs_catalogo.controles` para no tenerla en dos lugares.
