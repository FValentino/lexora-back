import bcrypt from "bcrypt";
import type { Pool } from "pg";
import { env } from "../config/env.js";

interface DevUser {
    email: string;
    fullName: string;
    isPlatformAdmin: boolean;
    password: string;
}

const DEV_ADMIN_PASSWORD = "LexoraDevAdmin2026!";
const DEV_USER_PASSWORD = "LexoraDevUser2026!";

function buildDevUsers(): DevUser[] {
    if (env.NODE_ENV === "production") {
        throw new Error("seed:users is development-only and refuses to run in production.");
    }

    const isDevelopment = env.NODE_ENV === "development";
    const adminPassword = env.DEV_ADMIN_PASSWORD ?? (isDevelopment ? DEV_ADMIN_PASSWORD : "");
    const userPassword = env.DEV_USER_PASSWORD ?? (isDevelopment ? DEV_USER_PASSWORD : "");

    if (!adminPassword || !userPassword) {
        throw new Error(
            "DEV_ADMIN_PASSWORD and DEV_USER_PASSWORD are required when NODE_ENV is not development."
        );
    }

    return [
        {
            email: "admin@lexora.com",
            fullName: "Administrador Lexora",
            isPlatformAdmin: true,
            password: adminPassword,
        },
        {
            email: "user@lexora.com",
            fullName: "Usuario Lexora",
            isPlatformAdmin: false,
            password: userPassword,
        },
    ];
}

async function upsertUser(pool: Pool, user: DevUser): Promise<void> {
    const passwordHash = await bcrypt.hash(user.password, 12);

    const result = await pool.query(
        `INSERT INTO public.users (
            email,
            password_hash,
            full_name,
            is_platform_admin,
            is_active
        )
        VALUES ($1, $2, $3, $4, TRUE)
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, full_name, is_platform_admin`,
        [user.email, passwordHash, user.fullName, user.isPlatformAdmin]
    );

    // Existing accounts keep their password, role, and active state; remove the user first to rotate.
    const created = result.rows[0];

    if (created) {
        console.log("Usuario de desarrollo creado:", created);
        return;
    }

    console.log("Usuario de desarrollo existente, sin cambios:", user.email);
}

async function main(): Promise<void> {
    const users = buildDevUsers();
    const { pool } = await import("../config/database.js");

    try {
        for (const user of users) {
            await upsertUser(pool, user);
        }
    } finally {
        await pool.end();
    }
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
