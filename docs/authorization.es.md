# Patrón obligatorio de autorización

Este documento explica el original en inglés: [authorization.md](./authorization.md). El original es la fuente de verdad.

## La idea en simple

La regla central es una sola: si un usuario no puede ver algo privado, la API responde "no encontrado" (`404`), no "prohibido" (`403`). Un `403` confirma que el recurso existe. Un `404` no confirma nada. Es la diferencia entre decir "esa caja está pero no es tuya" y no decir nada.

Antes cada módulo decidía permisos a su manera. Ahora hay una única recepción que revisa credenciales y devuelve una respuesta consistente para todos los endpoints.

## Qué cambia para el equipo

| Antes | Ahora |
|---|---|
| Cada endpoint comparaba roles y dueños por su cuenta. | Todos usan `src/services/authorization.service.ts`. |
| Un recurso privado ajeno podía responder `403`. | Responde `404` y no revela que existe. |
| El rol de admin se leía del token. | Se relee de la base en cada request; un usuario desactivado pierde acceso al instante. |

## Las piezas

- `res.locals.principal`: identidad confiable que deja el middleware de autenticación.
- `canRead` / `canWrite`: lectura y escritura de modelos y fuentes.
- `decideSourceWrite`: una sola decisión para escritura de fuentes: `allow`, `not_found` o `forbidden`.
- `canReadCase` / `canWriteCase`: lectura por membresía y escritura solo del dueño del caso. La lectura ya se aplica en `GET /api/v1/cases/:caseId`; la gestión de miembros queda para ML-09.
- `buildVisibilityClause`: filtro SQL para listados; nunca arma SQL con datos del usuario.

Un administrador no tiene pase automático a los casos ajenos. Los expedientes quedan para sus miembros.

## Escritura de fuentes

La escritura de una fuente tiene dos pasos. Una fuente privada ajena responde `404` para no revelar que existe. Una fuente institucional visible que no es del usuario responde `403`, porque ocultarla no aporta nada. El dueño o un administrador pueden escribir. La detección de direcciones duplicadas solo compara contra fuentes que el usuario puede ver, para no filtrar la existencia de una fuente privada ajena.

## Estado de los casos

La ruta `GET /api/v1/cases/:caseId` ya está montada en `src/routes/cases.routes.ts` y usa `verifyCaseMembership`. Un miembro recibe `200`; alguien sin membresía, incluido un administrador, recibe `404 CASE_NOT_FOUND` antes de que se lean los datos del caso. El listado, la creación, la edición, el archivado y la gestión de miembros quedan para ML-09.

## 404 o 403

| Situación | Respuesta |
|---|---|
| Modelo o fuente privada de otra persona | `404` |
| Caso sin membresía | `404` |
| Recurso institucional visible, escritura de alguien que no es dueño | `403` |
| Ruta solo para administradores, usuario común | `403` |

La regla del `404` protege la existencia de lo privado. Un recurso institucional ya es visible para los usuarios autenticados, así que ocultarlo no aporta nada: la acción prohibida se responde con `403`.

## Ejemplo correcto en palabras

1. Tomar la identidad de `res.locals.principal`.
2. Buscar el recurso.
3. Preguntar al helper central si puede leerlo.
4. Si no puede, responder `404` con un mensaje genérico.
5. Para escritura, preguntar primero si puede leerlo y después si puede escribirlo.

## Ejemplo incorrecto

Comparar a mano `visibilidad === "private"` y responder `403` revela que el recurso existe. También es incorrecto leer `isPlatformAdmin` del token: puede estar desactualizado después de una desactivación.

Para listados, filtrar en JavaScript después de traer todas las filas también es incorrecto: expone datos al proceso y no escala. El filtro va en SQL con `buildVisibilityClause`.

## Cómo saber que quedó bien

- [ ] El endpoint usa `res.locals.principal`.
- [ ] Usa un helper central y no comparaciones propias.
- [ ] La negativa de lectura privada responde `404`.
- [ ] La negativa de escritura sobre algo visible responde `403`.
- [ ] Los listados filtran con `buildVisibilityClause`.
- [ ] La escritura de fuentes usa `decideSourceWrite`.
- [x] La lectura de casos monta `verifyCaseMembership`; ninguna otra capacidad de casos se declara cerrada hasta implementarla.

## Siguiente paso

Aplicar el mismo patrón al próximo endpoint antes de fusionarlo.
