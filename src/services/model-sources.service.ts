import { AppDataSource } from "../config/data-source.js";
import type { Principal, Visibility } from "./authorization.service.js";
import { canRead, canWrite } from "./authorization.service.js";
import { buildVisibilityClause } from "./visibility.js";

interface ModelAccessRow {
    id: string;
    createdBy: string;
    visibility: Visibility;
}

interface SourceAccessRow {
    id: string;
    createdBy: string;
    visibility: string;
}

const SOURCE_COLUMNS = `
    s.id,
    s.type,
    s.title,
    s.issuer,
    s.url,
    s.jurisdiction_id AS "jurisdictionId",
    s.published_at AS "publishedAt",
    s.reviewed_at AS "reviewedAt",
    s.notes,
    s.visibility,
    s.created_by AS "createdBy",
    s.created_at AS "createdAt"
`;

async function findModelAccess(modelId: string): Promise<ModelAccessRow | null> {
    const rows = await AppDataSource.query(
        `SELECT id, created_by AS "createdBy", visibility FROM public.models WHERE id = $1`,
        [modelId]
    );

    return rows[0] ?? null;
}

async function findSourceAccess(sourceId: string): Promise<SourceAccessRow | null> {
    const rows = await AppDataSource.query(
        `SELECT id, created_by AS "createdBy", visibility FROM public.sources WHERE id = $1`,
        [sourceId]
    );

    return rows[0] ?? null;
}

function toResource(source: { createdBy: string; visibility: string }) {
    return {
        visibility: source.visibility === "private" ? "private" : "institution",
        ownerId: source.createdBy,
    } as const;
}

async function authorizeModelWrite(modelId: string, principal: Principal) {
    const model = await findModelAccess(modelId);

    if (!model) {
        return { error: "MODEL_NOT_FOUND" as const };
    }

    const resource = { visibility: model.visibility, ownerId: model.createdBy };

    if (!canRead(principal, resource)) {
        return { error: "MODEL_NOT_FOUND" as const };
    }

    if (!canWrite(principal, resource)) {
        return { error: "MODEL_FORBIDDEN" as const };
    }

    return { model };
}

export async function getModelSources(modelId: string, principal: Principal) {
    const model = await findModelAccess(modelId);

    if (!model || !canRead(principal, { visibility: model.visibility, ownerId: model.createdBy })) {
        return { error: "MODEL_NOT_FOUND" };
    }

    const sourceVisibility = buildVisibilityClause(principal, "s", 2);

    const items = await AppDataSource.query(
        `SELECT ${SOURCE_COLUMNS}
         FROM public.model_sources ms
         INNER JOIN public.sources s ON s.id = ms.source_id
         WHERE ms.model_id = $1
           AND ${sourceVisibility.sql}
         ORDER BY ms.created_at DESC`,
        [modelId, ...sourceVisibility.params]
    );

    return { items };
}

export async function associateSourceToModel(modelId: string, sourceId: string, principal: Principal) {
    const access = await authorizeModelWrite(modelId, principal);

    if ("error" in access) {
        return access;
    }

    const source = await findSourceAccess(sourceId);

    if (!source || !canRead(principal, toResource(source))) {
        return { error: "SOURCE_NOT_FOUND" };
    }

    const result = await AppDataSource.query(
        `INSERT INTO public.model_sources (model_id, source_id)
         VALUES ($1, $2)
         ON CONFLICT (model_id, source_id) DO NOTHING
         RETURNING source_id`,
        [modelId, sourceId]
    );

    if (result.length === 0) {
        return { error: "SOURCE_ALREADY_ASSOCIATED" };
    }

    const rows = await AppDataSource.query(
        `SELECT ${SOURCE_COLUMNS} FROM public.sources s WHERE s.id = $1`,
        [sourceId]
    );

    return { source: rows[0] };
}

export async function disassociateSourceFromModel(modelId: string, sourceId: string, principal: Principal) {
    const access = await authorizeModelWrite(modelId, principal);

    if ("error" in access) {
        return access;
    }

    const source = await findSourceAccess(sourceId);

    if (!source || !canRead(principal, toResource(source))) {
        return { error: "SOURCE_NOT_FOUND" };
    }

    const result = await AppDataSource.query(
        `DELETE FROM public.model_sources
         WHERE model_id = $1 AND source_id = $2
         RETURNING model_id`,
        [modelId, sourceId]
    );

    if (result.length === 0) {
        return { error: "ASSOCIATION_NOT_FOUND" };
    }

    return { disassociated: true };
}
