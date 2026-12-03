import { createMigrationFile } from "./migration-files.js";

function main(): void {
    const rawName = process.argv[2];

    if (!rawName) {
        throw new Error("Uso: migration:create <nombre-en-kebab-case>");
    }

    const filePath = createMigrationFile(rawName);

    console.log(`Migración creada: ${filePath}`);
}

try {
    main();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
}
