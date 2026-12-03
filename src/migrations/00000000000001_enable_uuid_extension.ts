import type { MigrationInterface, QueryRunner } from "typeorm";

export class EnableUuidExtension00000000000001 implements MigrationInterface {
    name = "EnableUuidExtension00000000000001";

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    }

    async down(_queryRunner: QueryRunner): Promise<void> {
        // Intentionally empty: dropping pgcrypto can break UUID defaults used by other schemas.
    }
}
