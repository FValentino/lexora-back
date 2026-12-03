import "reflect-metadata";
import { AppDataSource } from "../config/data-source.js";
import { env } from "../config/env.js";

type MigrationCommand = "run" | "undo";

function readCommand(): MigrationCommand {
    const command = process.argv[2] ?? "run";

    if (command !== "run" && command !== "undo") {
        throw new Error(`Comando desconocido: ${command}. Usá "run" o "undo".`);
    }

    return command;
}

function assertUndoAllowed(): void {
    if (env.NODE_ENV === "production") {
        throw new Error("No se puede revertir migraciones en producción.");
    }

    const confirmed =
        process.argv.slice(3).includes("--confirm") ||
        process.env.MIGRATION_UNDO_CONFIRM === "true";

    if (!confirmed) {
        throw new Error(
            'Revertir elimina datos. Repetí con "--confirm" o MIGRATION_UNDO_CONFIRM=true.'
        );
    }
}

async function main(): Promise<void> {
    const command = readCommand();

    if (command === "undo") {
        assertUndoAllowed();
    }

    await AppDataSource.initialize();

    try {
        if (command === "run") {
            const executed = await AppDataSource.runMigrations();
            console.log(`Migraciones ejecutadas: ${executed.length}`);
            executed.forEach((migration: { name: string }) => console.log(`- ${migration.name}`));
            return;
        }

        await AppDataSource.undoLastMigration();
        console.log("Última migración revertida");
    } finally {
        await AppDataSource.destroy();
    }
}

main().catch((error) => {
    console.error("Error al ejecutar migraciones:", error);
    process.exitCode = 1;
});
