import { AppDataSource } from "../config/data-source.js";
import type { Principal } from "./authorization.service.js";
import { buildVisibilityClause } from "./visibility.js";
import { normalizeUrl, sourceColumns } from "./source-sql.js";
import { decideSourceWrite, sourceIsReadable, visibleSourceMatches } from "./source-policy.js";

interface GetSourcesParams {
    page: number;
    limit: number;
    type?: string | undefined;
    q?: string | undefined;
    principal: Principal;
}

interface CreateSourceParams {
    type: string;
    title: string;
    issuer?: string | null;
    url?: string | null;
    jurisdictionId?: string | null;
    publishedAt?: string | null;
    notes?: string | null;
    visibility?: string;
    userId: string;
    principal: Principal;
}

interface UpdateSourceParams {
    title?: string;
    url?: string;
    type?: string;
}

export async function getSources(params: GetSourcesParams) {
    const { page, limit, type, q, principal } = params;

    const offset = (page - 1) * limit;
    const visibility = buildVisibilityClause(principal, "s", 1);
    const conditions: string[] = [visibility.sql];
    const values: unknown[] = [...visibility.params];

    if (type) {
        values.push(type);
        conditions.push(`s.type = $${values.length}`);
    }

    if (q?.trim()) {
        values.push(`%${q.trim()}%`);
        conditions.push(`s.title ILIKE $${values.length}`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countResult = await AppDataSource.query(
        `SELECT COUNT(*)::int AS total FROM public.sources s ${whereClause}`,
        values
    );

    const total = countResult[0].total;
    const listValues = [...values, limit, offset];

    const items = await AppDataSource.query(
        `
        SELECT ${sourceColumns("s")}
        FROM public.sources s
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT $${listValues.length - 1}
        OFFSET $${listValues.length}
        `,
        listValues
    );

    return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
}

export async function createSource(params: CreateSourceParams) {
    const {
        type, title, issuer, url, jurisdictionId,
        publishedAt, notes, visibility = "institution", userId, principal
    } = params;

    const normalizedUrl = url ? normalizeUrl(url) : null;

    return AppDataSource.transaction(async (manager) => {
        if (normalizedUrl) {
            await manager.query(
                `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
                [normalizedUrl]
            );

            const visible = buildVisibilityClause(principal, "s", 1);

            const existingSources: Array<{ url: string | null; visibility: string; createdBy: string }> = await manager.query(
                `
                SELECT ${sourceColumns("s")}
                FROM public.sources s
                WHERE s.url IS NOT NULL
                  AND ${visible.sql}
                `,
                visible.params
            );

            const existing = existingSources.find((source) =>
                visibleSourceMatches(principal, source, normalizedUrl)
            );

            if (existing) {
                return { exists: true as const, source: existing };
            }
        }

        const result = await manager.query(
            `
            INSERT INTO public.sources (
                type, title, issuer, url, jurisdiction_id,
                published_at, notes, visibility, created_by
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING ${sourceColumns()}
            `,
            [
                type, title, issuer ?? null, url ?? null,
                jurisdictionId ?? null, publishedAt ?? null,
                notes ?? null, visibility, userId
            ]
        );

        return result[0];
    });
}

export async function getSourceById(sourceId: string, principal: Principal) {
    const result = await AppDataSource.query(
        `
        SELECT ${sourceColumns()}
        FROM public.sources
        WHERE id = $1
        `,
        [sourceId]
    );

    const source = result[0];

    if (!source || !sourceIsReadable(principal, source)) {
        return null;
    }

    return source;
}

export async function updateSource(sourceId: string, params: UpdateSourceParams, principal: Principal) {
    return AppDataSource.transaction(async (manager) => {
        const current = await manager.query(
            `SELECT id, visibility, created_by AS "createdBy", url FROM public.sources WHERE id = $1`,
            [sourceId]
        );

        if (current.length === 0) return null;

        const decision = decideSourceWrite(principal, current[0]);

        if (decision === "not_found") return null;
        if (decision === "forbidden") return { forbidden: true as const };

        if (params.url !== undefined && params.url.trim() !== "") {
            const normalizedUrl = normalizeUrl(params.url);

            await manager.query(
                `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
                [normalizedUrl]
            );

            const visible = buildVisibilityClause(principal, "s", 2);

            const existingSources: Array<{ url: string | null; visibility: string; createdBy: string }> = await manager.query(
                `
                SELECT ${sourceColumns("s")}
                FROM public.sources s
                WHERE s.url IS NOT NULL
                  AND s.id <> $1
                  AND ${visible.sql}
                `,
                [sourceId, ...visible.params]
            );

            const existing = existingSources.find((source) =>
                visibleSourceMatches(principal, source, normalizedUrl)
            );

            if (existing) {
                return { exists: true as const, source: existing };
            }
        }

        const fields: string[] = [];
        const values: unknown[] = [sourceId];

        if (params.title !== undefined) {
            values.push(params.title);
            fields.push(`title = $${values.length}`);
        }

        if (params.url !== undefined) {
            values.push(params.url);
            fields.push(`url = $${values.length}`);
        }

        if (params.type !== undefined) {
            values.push(params.type);
            fields.push(`type = $${values.length}`);
        }

        if (fields.length === 0) {
            return getSourceById(sourceId, principal);
        }

        const result = await manager.query(
            `
            UPDATE public.sources
            SET ${fields.join(", ")}
            WHERE id = $1
            RETURNING ${sourceColumns()}
            `,
            values
        );

        return result[0] ?? null;
    });
}

export async function deleteSource(sourceId: string, principal: Principal) {
    const current = await AppDataSource.query(
        `SELECT id, visibility, created_by AS "createdBy", url FROM public.sources WHERE id = $1`,
        [sourceId]
    );

    if (current.length === 0) {
        return { deleted: false };
    }

    const decision = decideSourceWrite(principal, current[0]);

    if (decision === "not_found") return { deleted: false };
    if (decision === "forbidden") return { forbidden: true as const };

    const associations = await AppDataSource.query(
        `
        SELECT 1
        FROM public.model_sources
        WHERE source_id = $1
        LIMIT 1
        `,
        [sourceId]
    );

    if (associations.length > 0) return { inUse: true };

    const result = await AppDataSource.query(
        `DELETE FROM public.sources WHERE id = $1 RETURNING id`,
        [sourceId]
    );

    return { deleted: result.length > 0 };
}
