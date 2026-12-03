import dotenv from "dotenv";

dotenv.config({
    path: `.env.${process.env.NODE_ENV || "development"}`,
});

function getRequiredEnv(name: string): string {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Falta configurar la variable de entorno ${name}`);
    }

    return value;
}

function getBooleanEnv(name: string, fallback: boolean): boolean {
    const value = process.env[name];

    if (value === undefined || value === "") {
        return fallback;
    }

    return value.toLowerCase() !== "false";
}

function getIntegerEnv(name: string, fallback: number): number {
    const value = Number(process.env[name]);

    return Number.isInteger(value) && value > 0 ? value : fallback;
}

export const env = {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: Number(process.env.PORT || 3000),
    DATABASE_URL: getRequiredEnv("DATABASE_URL"),
    DATABASE_SSL: getBooleanEnv("DATABASE_SSL", true),
    DATABASE_SSL_REJECT_UNAUTHORIZED: getBooleanEnv("DATABASE_SSL_REJECT_UNAUTHORIZED", true),
    DB_POOL_MAX: getIntegerEnv("DB_POOL_MAX", 10),
    JWT_SECRET: getRequiredEnv("JWT_SECRET"),
    DEV_ADMIN_PASSWORD: process.env.DEV_ADMIN_PASSWORD,
    DEV_USER_PASSWORD: process.env.DEV_USER_PASSWORD,
};