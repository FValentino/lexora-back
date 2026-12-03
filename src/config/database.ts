import { Pool } from "pg";
import { buildPostgresOptions } from "./postgres.js";

const options = buildPostgresOptions();

export const pool = new Pool({
    connectionString: options.url,
    ssl: options.ssl,
    max: options.max,
    connectionTimeoutMillis: options.connectionTimeoutMillis,
    idleTimeoutMillis: options.idleTimeoutMillis,
});
