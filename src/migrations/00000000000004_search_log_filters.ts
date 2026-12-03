import type { MigrationInterface, QueryRunner } from "typeorm";

export class SearchLogFilters00000000000004 implements MigrationInterface {
    name = "SearchLogFilters00000000000004";

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE public.search_logs
            ADD COLUMN filters JSONB NOT NULL DEFAULT '{}'::jsonb
        `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE public.search_logs
            DROP COLUMN filters
        `);
    }
}
