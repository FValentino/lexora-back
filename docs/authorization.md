# Authorization pattern for every endpoint

Private data must not confirm that it exists. When a user cannot read a private resource, the API answers `404 Not Found`, not `403 Forbidden`. A `403` tells the caller "the resource is there, but not for you"; a `404` tells them nothing. That difference is the core of Lexora's authorization rule.

All role and ownership decisions now come from one place: `src/services/authorization.service.ts`. Endpoints must not invent their own comparisons.

## Quick path

1. Read the authenticated principal from `res.locals.principal`.
2. Call `canRead`, `canWrite`, `canReadCase`, or `canWriteCase`.
3. Map a read denial to `404`; map a write denial on a visible resource to `403`.
4. For source writes, `decideSourceWrite` from `src/services/source-policy.ts` returns `allow`, `not_found`, or `forbidden`.
5. For list queries, add `buildVisibilityClause` from `src/services/visibility.ts` instead of filtering in memory.

## The principal

`src/middlewares/authenticate.ts` verifies the session cookie, reloads the user from the database, and rejects inactive users or revoked sessions. It then sets:

| Location | Value | Use |
|----------|-------|-----|
| `res.locals.principal` | `{ userId, isPlatformAdmin }` | Pass to authorization helpers. |
| `res.locals.userId` | user id | Legacy calls and audit fields. |
| `res.locals.isPlatformAdmin` | boolean from the database | Do not trust the token claim. |

The token claim is only a hint. The database is the truth, so a deactivated user or a bumped `sessionVersion` loses access immediately.

## Helpers

| Helper | Returns true when | Where to use |
|--------|-------------------|--------------|
| `isAdmin(principal)` | The user is a platform admin. | Admin-only routes through `authorize`. |
| `canRead(principal, resource)` | Admin, institution resource, or private resource owned by the caller. | Detail reads and list access checks. |
| `canWrite(principal, resource)` | Admin or the owner. | Updates, deletes, visibility changes. |
| `decideSourceWrite(principal, source)` | `allow`, `not_found`, or `forbidden` in one step. | Source update and delete. |
| `canReadCase(principal, role)` | Role is `owner` or `collaborator`. | `GET /api/v1/cases/:caseId`; case documents once those routes exist. |
| `canWriteCase(principal, role)` | Role is `owner`. | Adding or removing case collaborators, in ML-09. |
| `readOutcome` / `writeOutcome` | `"allow"` or `RESOURCE_NOT_FOUND`. | Services that must return a not-found marker. |

`resource` is `{ visibility: "institution" | "private", ownerId: string }`.

Admins do not get an implicit pass on cases. Case files stay private to their members, even for platform admins.

## Source writes

Source writes use a two-step decision, not a read check:

1. A private source owned by someone else is `not_found` (HTTP `404`), so its existence stays hidden.
2. An institution source the caller does not own is `forbidden` (HTTP `403`), because the source is already visible.
3. The owner or an admin gets `allow`.

The URL duplicate check is also scoped to sources the caller can see. A duplicate of someone else's private source must not reveal that source's existence.

## 404 or 403

| Situation | Answer | Why |
|-----------|--------|-----|
| Private model or source owned by someone else | `404` | The caller must not learn it exists. |
| Case with no membership | `404` | Same rule. |
| Institution resource, caller is not the owner, write attempted | `403` | The resource is visible, so hiding it is pointless; the action is forbidden. |
| Admin-only route, caller is not an admin | `403` | Role is known from the session. |

The 404 rule applies to read access to private resources. An institution resource is public to authenticated users, so a denied write is a `403`.

## Lists

Never load every row and filter with `.filter()` in JavaScript. Apply the predicate in SQL so the database does the work:

```ts
const visibility = buildVisibilityClause(principal, "m", 1);
const conditions = [visibility.sql];
const values = [...visibility.params];
```

The builder returns SQL plus ordered parameters. It never concatenates user input, and it rejects unsafe table aliases. For admins it returns `TRUE`; for everyone else it returns `(alias.visibility = 'institution' OR alias.created_by = $n)`.

## Correct examples

Detail read with the central helper:

```ts
const principal = res.locals.principal;
const model = await findModel(modelId);

if (!model || !canRead(principal, { visibility: model.visibility, ownerId: model.createdBy })) {
    return res.status(404).json({ error: { code: "MODEL_NOT_FOUND", message: "Modelo no encontrado" } });
}
```

Write with the two-step check. A private resource owned by someone else is hidden as not found; a visible institution resource is forbidden:

```ts
if (!canRead(principal, resource)) return res.status(404).json({ error: { code: "MODEL_NOT_FOUND" } });
if (!canWrite(principal, resource)) return res.status(403).json({ error: { code: "MODEL_FORBIDDEN" } });
```

Case membership on `GET /api/v1/cases/:caseId`:

```ts
const role = await getCaseMembershipRole(caseId, principal.userId);

if (!canReadCase(principal, role)) {
    return res.status(404).json({ error: { code: "CASE_NOT_FOUND" } });
}
```

**Case status:** `GET /api/v1/cases/:caseId` is mounted in `src/routes/cases.routes.ts` and uses `src/middlewares/verifyCaseMembership.ts`. A member gets `200`; a non-member, including an admin without membership, gets `404 CASE_NOT_FOUND` before case data is read. List, create, update, archive, and membership management remain ML-09.

## Incorrect examples

Do not return 403 for a private resource:

```ts
if (model.visibility === "private" && model.createdBy !== res.locals.userId) {
    return res.status(403).json({ message: "No tenés permisos" }); // leaks existence
}
```

Do not re-implement role rules per module:

```ts
if (!res.locals.isPlatformAdmin && model.createdBy !== res.locals.userId) {
    // duplicated rule, drifts from the central helper
}
```

Do not trust the token for admin status:

```ts
if (payload.isPlatformAdmin) {
    // stale after deactivation or role change; authenticate already read the database
}
```

## Checklist

- [ ] The endpoint reads `res.locals.principal`.
- [ ] Authorization uses a function from `authorization.service.ts`.
- [ ] Private read denial answers `404`.
- [ ] Visible write denial answers `403`.
- [ ] List queries use `buildVisibilityClause`.
- [ ] Source update and delete use `decideSourceWrite`.
- [x] Case reads mount `verifyCaseMembership`; no other case capability is claimed closed until implemented.
- [ ] No endpoint compares `isPlatformAdmin` or `createdBy` by hand.

## Next step

Apply the same pattern to the next endpoint before merging it.
