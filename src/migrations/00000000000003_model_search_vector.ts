import type { MigrationInterface, QueryRunner } from "typeorm";

export class ModelSearchVector00000000000003 implements MigrationInterface {
    name = "ModelSearchVector00000000000003";

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE public.models
            ADD COLUMN search_vector tsvector
            GENERATED ALWAYS AS (
                to_tsvector(
                    'spanish',
                    COALESCE(title, '') || ' ' ||
                    COALESCE(summary, '') || ' ' ||
                    COALESCE(purpose, '') || ' ' ||
                    COALESCE(content_md, '')
                )
            ) STORED
        `);

        await queryRunner.query(`DROP INDEX IF EXISTS public.models_fts_idx`);
        await queryRunner.query(`
            CREATE INDEX models_fts_idx
            ON public.models USING GIN (search_vector)
        `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS public.models_fts_idx`);
        await queryRunner.query(`ALTER TABLE public.models DROP COLUMN search_vector`);
        await queryRunner.query(`
            CREATE INDEX models_fts_idx
            ON public.models
            USING GIN (
                to_tsvector(
                    'spanish',
                    COALESCE(title, '') || ' ' ||
                    COALESCE(summary, '') || ' ' ||
                    COALESCE(purpose, '') || ' ' ||
                    COALESCE(content_md, '')
                )
            )
        `);
    }
}
