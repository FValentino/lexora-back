import type { MigrationInterface, QueryRunner } from "typeorm";

export class BaselineSchema00000000000002 implements MigrationInterface {
    name = "BaselineSchema00000000000002";

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.jurisdictions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name VARCHAR(150) NOT NULL,
                scope VARCHAR(50) NOT NULL
                    CHECK (scope IN ('provincial', 'nacional', 'federal')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                full_name VARCHAR(150) NOT NULL,
                is_platform_admin BOOLEAN NOT NULL DEFAULT FALSE,
                is_active BOOLEAN NOT NULL DEFAULT TRUE,
                jurisdiction_id UUID REFERENCES public.jurisdictions(id),
                session_version INT NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            ALTER TABLE public.users
                ADD COLUMN IF NOT EXISTS jurisdiction_id UUID,
                ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN NOT NULL DEFAULT FALSE,
                ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
        `);

        await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'users_jurisdiction_id_fkey'
                      AND conrelid = 'public.users'::regclass
                ) THEN
                    ALTER TABLE public.users
                        ADD CONSTRAINT users_jurisdiction_id_fkey
                        FOREIGN KEY (jurisdiction_id)
                        REFERENCES public.jurisdictions(id);
                END IF;
            END
            $$
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.categories (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                parent_id UUID REFERENCES public.categories(id),
                name VARCHAR(150) NOT NULL,
                slug VARCHAR(150) UNIQUE NOT NULL,
                kind VARCHAR(20) NOT NULL CHECK (kind IN ('rama', 'tramite', 'tipo')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.sources (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                type VARCHAR(30) NOT NULL
                    CHECK (type IN ('legislacion', 'jurisprudencia', 'doctrina', 'link', 'bibliografia')),
                title VARCHAR(300) NOT NULL,
                issuer VARCHAR(200),
                url TEXT,
                jurisdiction_id UUID REFERENCES public.jurisdictions(id),
                published_at DATE,
                reviewed_at TIMESTAMPTZ,
                notes TEXT,
                visibility VARCHAR(20) NOT NULL DEFAULT 'institution'
                    CHECK (visibility IN ('institution', 'private')),
                created_by UUID NOT NULL REFERENCES public.users(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.cases (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                title VARCHAR(200) NOT NULL,
                description TEXT,
                status VARCHAR(20) NOT NULL DEFAULT 'abierto'
                    CHECK (status IN ('abierto', 'archivado')),
                created_by UUID NOT NULL REFERENCES public.users(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.case_members (
                case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
                user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
                member_role VARCHAR(20) NOT NULL
                    CHECK (member_role IN ('owner', 'collaborator')),
                added_by UUID NOT NULL REFERENCES public.users(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                PRIMARY KEY (case_id, user_id)
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.models (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                title VARCHAR(200) NOT NULL,
                slug VARCHAR(220) UNIQUE NOT NULL,
                summary TEXT NOT NULL,
                purpose TEXT NOT NULL,
                when_to_use TEXT,
                limitations TEXT,
                requirements TEXT,
                documentation TEXT,
                content_md TEXT NOT NULL,
                visibility VARCHAR(20) NOT NULL DEFAULT 'institution'
                    CHECK (visibility IN ('institution', 'private')),
                category_id UUID REFERENCES public.categories(id),
                jurisdiction_id UUID REFERENCES public.jurisdictions(id),
                status VARCHAR(30) NOT NULL DEFAULT 'borrador'
                    CHECK (status IN ('borrador', 'pendiente_revision', 'revisado', 'requiere_actualizacion')),
                reviewed_at TIMESTAMPTZ,
                reviewed_by UUID REFERENCES public.users(id),
                created_by UUID NOT NULL REFERENCES public.users(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.search_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                query VARCHAR(300) NOT NULL,
                results_count INT NOT NULL,
                user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS public.model_sources (
                model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
                source_id UUID NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                PRIMARY KEY (model_id, source_id)
            )
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS idx_categories_parent_id
            ON public.categories(parent_id)
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS models_fts_idx
            ON public.models
            USING GIN (
                to_tsvector(
                    'spanish',
                    title || ' ' || summary || ' ' || purpose || ' ' || content_md
                )
            )
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS models_visibility_status_idx
            ON public.models(visibility, status)
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS models_category_id_idx
            ON public.models(category_id)
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS models_jurisdiction_id_idx
            ON public.models(jurisdiction_id)
        `);

        await queryRunner.query(`
            INSERT INTO public.jurisdictions (name, scope)
            SELECT 'Corrientes', 'provincial'
            WHERE NOT EXISTS (
                SELECT 1 FROM public.jurisdictions WHERE name = 'Corrientes'
            )
            ON CONFLICT DO NOTHING
        `);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        // Destructive: removes every application table and its data. Read docs/migrations.md first.
        await queryRunner.query(`DROP TABLE IF EXISTS public.model_sources CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.search_logs CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.models CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.case_members CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.cases CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.sources CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.categories CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.users CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS public.jurisdictions CASCADE`);
    }
}
