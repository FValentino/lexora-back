export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

export interface Pagination {
    page: number;
    limit: number;
}

export function parsePositiveInteger(value: unknown, fallback: number): number {
    const parsed = typeof value === "number" ? value : Number(value);

    if (!Number.isInteger(parsed) || parsed < 1) {
        return fallback;
    }

    return parsed;
}

export function parsePagination(query: { page?: unknown; limit?: unknown }): Pagination {
    const page = parsePositiveInteger(query.page, DEFAULT_PAGE);
    const limit = Math.min(parsePositiveInteger(query.limit, DEFAULT_LIMIT), MAX_LIMIT);

    return { page, limit };
}
