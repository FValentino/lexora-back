import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const MIGRATIONS_DIR = "src/migrations";

const MIGRATION_FILE_PATTERN = /^\d+[-_][a-z0-9][a-z0-9-_]*\.(ts|js)$/i;
const MIGRATION_NAME_PATTERN = /^[a-z0-9][a-z0-9-_]*$/i;

function toClassName(name: string): string {
    return name
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("");
}

export function migrationsDirectory(cwd = process.cwd()): string {
    return resolve(cwd, MIGRATIONS_DIR);
}

export function migrationGlob(dir = migrationsDirectory()): string {
    return resolve(dir, "*.{ts,js}");
}

export function listMigrationFiles(dir = migrationsDirectory()): string[] {
    return readdirSync(dir)
        .filter((file) => MIGRATION_FILE_PATTERN.test(file))
        .sort();
}

export function createMigrationFile(
    rawName: string,
    options: { dir?: string; timestamp?: number } = {}
): string {
    if (!MIGRATION_NAME_PATTERN.test(rawName)) {
        throw new Error("Uso: migration:create <nombre-en-kebab-case>");
    }

    const timestamp = options.timestamp ?? Date.now();
    const dir = options.dir ?? migrationsDirectory();
    const className = `${toClassName(rawName)}${timestamp}`;
    const filePath = resolve(dir, `${timestamp}-${rawName}.ts`);

    const template = `import type { MigrationInterface, QueryRunner } from "typeorm";

export class ${className} implements MigrationInterface {
    name = "${className}";

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(\`-- TODO: write the forward migration\`);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(\`-- TODO: write the rollback migration\`);
    }
}
`;

    mkdirSync(dir, { recursive: true });
    writeFileSync(filePath, template, { flag: "wx" });

    return filePath;
}
