export interface SourceRow {
    id: string;
    visibility: string;
    createdBy: string;
    url: string | null;
}

export function sourceColumns(alias = ""): string {
    const prefix = alias ? `${alias}.` : "";

    return `
        ${prefix}id, ${prefix}type, ${prefix}title, ${prefix}issuer, ${prefix}url,
        ${prefix}jurisdiction_id AS "jurisdictionId",
        ${prefix}published_at AS "publishedAt",
        ${prefix}reviewed_at AS "reviewedAt",
        ${prefix}notes, ${prefix}visibility,
        ${prefix}created_by AS "createdBy",
        ${prefix}created_at AS "createdAt"
    `;
}

export function normalizeUrl(value: string): string {
    const url = new URL(value.trim());

    url.hash = "";

    if (url.pathname.length > 1) {
        url.pathname = url.pathname.replace(/\/+$/, "");
    }

    return url.toString();
}

export function findNormalized(
    sources: Array<{ url: string | null }>,
    normalizedUrl: string
): { url: string | null } | null {
    return sources.find((source) => {
        if (!source.url) return false;

        try {
            return normalizeUrl(source.url) === normalizedUrl;
        } catch {
            return false;
        }
    }) ?? null;
}
