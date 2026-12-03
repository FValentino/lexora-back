# Ejecutar y revertir migraciones de base de datos sin romper nada

Este documento explica el original en inglés: [migrations.md](./migrations.md). El original es la fuente de verdad.

## La idea en simple

Una migración es una receta con número de versión. La base de datos sabe en qué paso está y aplica solo las recetas que faltan. Antes las recetas estaban repartidas en archivos SQL de Supabase que se pisaban entre sí. Ahora hay un solo cuaderno ordenado en `src/migrations` y TypeORM lleva la cuenta.

## Qué cambia para el equipo

| Antes | Ahora |
|---|---|
| Cada cambio se escribía a mano en un SQL de Supabase. | Se genera un archivo TypeORM y se revisa antes de aplicar. |
| No había forma confiable de revertir. | `pnpm migration:revert` ejecuta el `down()` de la última migración. |
| Dos personas podían aplicar cambios distintos sin saberlo. | La tabla `migrations` registra qué se aplicó. |

Los archivos viejos de `supabase/migrations/*.sql` quedan como historia. No se editan. La migración base usa `IF NOT EXISTS`, así que una base que ya tenía esas tablas no se rompe: se adapta.

## Las migraciones nuevas se descubren solas

El registro de migraciones ya no es una lista fija: toma todos los archivos de `src/migrations`. Por eso un archivo generado con `pnpm migration:create` queda disponible para `pnpm migration:run` sin tocar otra lista. El flujo es crear, escribir `up()` y `down()`, aplicar en desarrollo y revertir una vez para comprobar que `down()` funciona. La prueba automática sin base verifica que el archivo generado aparece en el descubrimiento; no puede verificar el resultado en la base.

`00000000000003_model_search_vector.ts` agrega a modelos la columna almacenada `search_vector` en español y reemplaza el índice de expresión por un índice GIN sobre esa columna. PostgreSQL mantiene el vector actualizado cuando cambian los campos indexados.

`00000000000004_search_log_filters.ts` agrega una columna JSONB `filters` a los registros de búsquedas sin resultados. Su `down()` elimina la columna y los filtros guardados.

Revertir borra datos. El comando se niega en producción y sin confirmación explícita, porque el `down()` de la migración base elimina todas las tablas de la aplicación.

## Comandos

- `pnpm migration:create <nombre>`: crea el esqueleto, sin tocar la base.
- `pnpm migration:run`: aplica lo pendiente.
- `pnpm migration:revert -- --confirm`: revierte la última. Sin `--confirm` se niega, y en producción también.
- `pnpm seed:users`: carga los usuarios de desarrollo.

## Pooler o conexión directa

El pooler de Supabase es como la recepción de un restaurante: muchos clientes comparten pocas mesas en la cocina. La conexión directa es entrar a la cocina. El backend y las migraciones usan el pooler (puerto `5432`) porque abre y cierra conexiones todo el tiempo. Una migración que se corta a mitad deja la base en un estado intermedio; por eso conviene una conexión estable y un backup antes de producción.

Por defecto se cifra la conexión y se verifica el certificado del servidor. Si una máquina de desarrollo no confía en la cadena de Supabase, se puede desactivar la verificación solo en desarrollo con `DATABASE_SSL_REJECT_UNAUTHORIZED=false`; en producción siempre queda activa. `DATABASE_SSL=false` no significa "cifrar sin verificar": significa apagar el cifrado por completo, y solo sirve para una base local sin TLS.

## Antes de producción

1. Confirmar que hay backup o recuperación a un punto en el tiempo.
2. Probar la migración en una copia de staging.
3. Leer el `down()`: si borra una columna o una tabla, pierde datos.
4. No ejecutar dos migraciones a la vez desde máquinas distintas.

La migración base borra todas las tablas de la aplicación en su `down()`. Sirve para resetear un entorno local, no para producción.

## Cómo saber que quedó bien

- [ ] `pnpm migration:run` termina sin errores.
- [ ] La tabla `migrations` muestra las entradas esperadas.
- [ ] La jurisdicción Corrientes aparece una sola vez.
- [ ] Hay backup antes de cualquier cambio en producción.
- [ ] Toda reversión se ejecutó con `--confirm`, nunca en producción, después de leer el `down()`.

## Siguiente paso

Leer `docs/authorization.es.md` antes de agregar endpoints que lean datos privados.
