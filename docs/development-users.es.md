# Usuarios de desarrollo y cómo recargarlos

Este documento explica el original en inglés: [development-users.md](./development-users.md). El original es la fuente de verdad.

## La idea en simple

Para probar la aplicación hacen falta dos cuentas: una de administrador y una común. Son usuarios de desarrollo, no de producción. Se cargan con `pnpm seed:users` y se pueden volver a cargar sin duplicar nada, porque el comando actualiza los mismos correos.

## Cuentas por defecto

| Rol | Correo | Contraseña por defecto |
|---|---|---|
| Administrador | `admin@lexora.com` | `LexoraDevAdmin2026!` |
| Usuario común | `user@lexora.com` | `LexoraDevUser2026!` |

Las contraseñas se pueden cambiar con `DEV_ADMIN_PASSWORD` y `DEV_USER_PASSWORD` en el archivo de entorno. El seed las lee al ejecutarse.

## Por qué cambió la contraseña vieja

Una versión anterior dejó escrita en el repositorio la contraseña `LexoraAdmin2026!`. Quedó en el historial de git y hay que tratarla como comprometida. La nueva por defecto es distinta a propósito. Si alguna base todavía usa la vieja, hay que cambiarla: no se debe volver a usar ese texto.

## Cómo recargar

1. Verificar que `DATABASE_URL` apunta a la base de desarrollo.
2. Ejecutar `pnpm seed:users`.
3. Iniciar sesión con alguno de los correos.
4. Si falla, revisar que el hash se actualizó y que `is_active` es verdadero.

El seed actualiza hash, nombre, rol de administrador y estado activo. No borra otros usuarios ni cambia `session_version`.

La protección de producción aparece antes de abrir cualquier conexión a la base. Si `NODE_ENV=production`, el comando termina con error. En cualquier entorno que no sea `development`, `DEV_ADMIN_PASSWORD` y `DEV_USER_PASSWORD` son obligatorias; solo desarrollo conserva las contraseñas por defecto. La idempotencia se mantiene en desarrollo: volver a ejecutarlo actualiza las mismas dos filas.

## Advertencia de producción

Nunca ejecutar `pnpm seed:users` contra producción. El comando ya se niega antes de conectarse, pero la regla sigue importando: de lo contrario crearía o sobrescribiría administradores con contraseñas de desarrollo conocidas. En producción los usuarios se crean desde los endpoints de administración con una contraseña fuerte, y las credenciales de desarrollo no se reutilizan.

## Cómo saber que quedó bien

- [ ] `pnpm seed:users` terminó sin errores.
- [ ] Las dos cuentas pueden iniciar sesión.
- [ ] En la base hay hashes, nunca texto plano.
- [ ] Las variables de entorno están definidas si no se aceptan los valores por defecto.
- [ ] La contraseña vieja `LexoraAdmin2026!` no aparece en ningún entorno.
