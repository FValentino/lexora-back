import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    createMigrationFile,
    listMigrationFiles,
    migrationGlob,
    migrationsDirectory,
} from "./migration-files.js";

test("a generated migration is discovered by the migration list", () => {
    const dir = mkdtempSync(join(tmpdir(), "lexora-migrations-"));

    try {
        const filePath = createMigrationFile("add-example-column", {
            dir,
            timestamp: 123,
        });

        assert.equal(existsSync(filePath), true);
        assert.deepEqual(listMigrationFiles(dir), ["123-add-example-column.ts"]);
        assert.equal(migrationGlob(dir), join(dir, "*.{ts,js}"));
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test("non-migration files are ignored during discovery", () => {
    const dir = mkdtempSync(join(tmpdir(), "lexora-migrations-"));

    try {
        createMigrationFile("first-change", { dir, timestamp: 10 });
        writeFileSync(join(dir, "notes.txt"), "not a migration");

        assert.deepEqual(listMigrationFiles(dir), ["10-first-change.ts"]);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test("creating the same migration twice is rejected instead of overwriting", () => {
    const dir = mkdtempSync(join(tmpdir(), "lexora-migrations-"));

    try {
        createMigrationFile("duplicate", { dir, timestamp: 55 });

        assert.throws(
            () => createMigrationFile("duplicate", { dir, timestamp: 55 }),
            /EEXIST/
        );
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test("the repository migrations directory contains the baseline and search migrations", () => {
    const files = listMigrationFiles(migrationsDirectory());

    assert.equal(files.includes("00000000000001_enable_uuid_extension.ts"), true);
    assert.equal(files.includes("00000000000002_baseline_schema.ts"), true);
    assert.equal(files.includes("00000000000003_model_search_vector.ts"), true);
    assert.equal(files.includes("00000000000004_search_log_filters.ts"), true);
});
