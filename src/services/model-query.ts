import type { Principal, Visibility } from "./authorization.service.js";
import { buildVisibilityClause } from "./visibility.js";

export type ReviewStatus =
    | "borrador"
    | "pendiente_revision"
    | "revisado"
    | "requiere_actualizacion";

export type ModelSort = "relevance" | "updatedAt" | "createdAt" | "title";

export interface ModelListFilters {
    page: number;
    limit: number;
    q?: string;
    categoryId?: string;
    jurisdictionId?: string;
    reviewStatus?: ReviewStatus;
    visibility?: Visibility;
    sort?: ModelSort;
}

export interface ModelListSql {
    count: { text: string; values: unknown[] };
    list: { text: string; values: unknown[] };
    loggedQuery: string | undefined;
}

export function buildModelListSql(principal: Principal, filters: ModelListFilters): ModelListSql {
    const { page, limit, q, categoryId, jurisdictionId, reviewStatus, visibility, sort } = filters;

    const query = q?.trim();
    const offset = (page - 1) * limit;
    const visibilityFragment = buildVisibilityClause(principal, "m", 1);

    const conditions: string[] = [visibilityFragment.sql];
    const values: unknown[] = [...visibilityFragment.params];

    if (visibility === "private") {
        conditions.push("m.visibility = 'private'");
    }

    if (visibility === "institution") {
        conditions.push("m.visibility = 'institution'");
    }

    if (reviewStatus) {
        values.push(reviewStatus);
        conditions.push(`m.status = $${values.length}`);
    }

    if (jurisdictionId) {
        values.push(jurisdictionId);
        conditions.push(`m.jurisdiction_id = $${values.length}`);
    }

    if (categoryId) {
        values.push(categoryId);
        conditions.push(`
            m.category_id IN (
                WITH RECURSIVE category_tree AS (
                    SELECT id
                    FROM public.categories
                    WHERE id = $${values.length}

                    UNION ALL

                    SELECT c.id
                    FROM public.categories c
                    INNER JOIN category_tree ct ON c.parent_id = ct.id
                )
                SELECT id FROM category_tree
            )
        `);
    }

    if (query) {
        values.push(query);

        conditions.push(`
            to_tsvector(
                'spanish',
                COALESCE(m.title, '') || ' ' ||
                COALESCE(m.summary, '') || ' ' ||
                COALESCE(m.purpose, '') || ' ' ||
                COALESCE(m.content_md, '')
            ) @@ plainto_tsquery('spanish', $${values.length})
        `);
    }

    const whereClause = conditions.join(" AND ");

    let orderClause = "m.updated_at DESC";

    if (query && (!sort || sort === "relevance")) {
        orderClause = `
            ts_rank(
                to_tsvector(
                    'spanish',
                    COALESCE(m.title, '') || ' ' ||
                    COALESCE(m.summary, '') || ' ' ||
                    COALESCE(m.purpose, '') || ' ' ||
                    COALESCE(m.content_md, '')
                ),
                plainto_tsquery('spanish', $${values.length})
            ) DESC
        `;
    } else if (sort === "createdAt") {
        orderClause = "m.created_at DESC";
    } else if (sort === "title") {
        orderClause = "m.title ASC";
    } else if (sort === "updatedAt") {
        orderClause = "m.updated_at DESC";
    }

    const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM public.models m
        WHERE ${whereClause}
    `;

    const listValues = [...values, limit, offset];

    const listQuery = `
        SELECT
            m.id,
            m.title,
            m.slug,
            m.summary,
            m.visibility,
            m.category_id,
            m.jurisdiction_id,
            m.status,
            m.created_by,
            m.created_at,
            m.updated_at
        FROM public.models m
        WHERE ${whereClause}
        ORDER BY ${orderClause}
        LIMIT $${listValues.length - 1}
        OFFSET $${listValues.length}
    `;

    return {
        count: { text: countQuery, values },
        list: { text: listQuery, values: listValues },
        loggedQuery: query,
    };
}

export function sourceVisibilityForModel(principal: Principal): { clause: string; params: string[] } {
    const fragment = buildVisibilityClause(principal, "s", 2);

    return { clause: fragment.sql, params: fragment.params };
}
