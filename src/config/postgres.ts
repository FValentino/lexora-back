import { env } from "./env.js";

export interface PostgresOptions {
    url: string;
    ssl: false | { rejectUnauthorized: boolean };
    max: number;
    connectionTimeoutMillis: number;
    idleTimeoutMillis: number;
}

export function buildPostgresOptions(): PostgresOptions {
    const rejectUnauthorized =
        env.NODE_ENV === "production" ? true : env.DATABASE_SSL_REJECT_UNAUTHORIZED;

    return {
        url: env.DATABASE_URL,
        ssl: env.DATABASE_SSL ? { rejectUnauthorized } : false,
        max: env.DB_POOL_MAX,
        connectionTimeoutMillis: 10_000,
        idleTimeoutMillis: 30_000,
    };
}
