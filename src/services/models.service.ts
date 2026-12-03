import { AppDataSource } from "../config/data-source.js";
import { Model } from "../entities/Model.js";
import type { Principal, Visibility } from "./authorization.service.js";
import { canRead, canWrite } from "./authorization.service.js";
import { buildModelListSql, sourceVisibilityForModel } from "./model-query.js";
import type { ModelSort, ReviewStatus } from "./model-query.js";

interface GetModelsParams {
    userId: string;
    isPlatformAdmin: boolean;
    page: number;
    limit: number;
    q?: string;
    categoryId?: string;
    jurisdictionId?: string;
    reviewStatus?: ReviewStatus;
    visibility?: Visibility;
    sort?: ModelSort;
}

interface CreateModelData {
    title: string;
    slug: string;
    summary: string;
    purpose: string;
    contentMd: string;
    whenToUse?: string | null;
    limitations?: string | null;
    requirements?: string | null;
    documentation?: string | null;
    visibility?: Visibility;
    categoryId?: string | null;
    jurisdictionId?: string | null;
}

interface UpdateModelData {
    title?: string;
    slug?: string;
    summary?: string;
    purpose?: string;
    contentMd?: string;
    whenToUse?: string | null;
    limitations?: string | null;
    requirements?: string | null;
    documentation?: string | null;
    categoryId?: string | null;
    jurisdictionId?: string | null;
}

const modelRepository = AppDataSource.getRepository(Model);

function toPrincipal(userId: string, isPlatformAdmin: boolean): Principal {
    return { userId, isPlatformAdmin };
}

function modelAccessResource(model: Model) {
    return { visibility: model.visibility, ownerId: model.createdBy };
}

async function findWritableModel(modelId: string, principal: Principal): Promise<Model> {
    const model = await modelRepository.findOneBy({ id: modelId });

    if (!model) {
        throw new Error("MODEL_NOT_FOUND");
    }

    const resource = modelAccessResource(model);

    if (!canRead(principal, resource)) {
        throw new Error("MODEL_NOT_FOUND");
    }

    if (!canWrite(principal, resource)) {
        throw new Error("MODEL_FORBIDDEN");
    }

    return model;
}

export async function getModels(params: GetModelsParams) {
    const { userId, isPlatformAdmin, page, limit } = params;
    const principal = toPrincipal(userId, isPlatformAdmin);

    const sql = buildModelListSql(principal, params);

    const countResult = await AppDataSource.query(sql.count.text, sql.count.values);
    const total = countResult[0].total;

    if (sql.loggedQuery && total === 0) {
        await AppDataSource.query(
            `
            INSERT INTO public.search_logs (
                query,
                results_count,
                user_id,
                filters
            )
            VALUES ($1, $2, $3, $4::jsonb)
            `,
            [sql.loggedQuery, total, userId, JSON.stringify(sql.loggedFilters)]
        );
    }

    const items = await AppDataSource.query(sql.list.text, sql.list.values);

    return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
}

export async function getModelById(modelId: string, userId: string, isPlatformAdmin: boolean) {
    const principal = toPrincipal(userId, isPlatformAdmin);
    const model = await modelRepository.findOneBy({ id: modelId });

    if (!model || !canRead(principal, modelAccessResource(model))) {
        throw new Error("MODEL_NOT_FOUND");
    }

    const sourceVisibility = sourceVisibilityForModel(principal);

    const sources = await AppDataSource.query(
        `
        SELECT
            s.id,
            s.type,
            s.title,
            s.issuer,
            s.url,
            s.jurisdiction_id AS "jurisdictionId",
            s.published_at AS "publishedAt",
            s.reviewed_at AS "reviewedAt",
            s.notes,
            s.visibility,
            s.created_by AS "createdBy",
            s.created_at AS "createdAt"
        FROM public.model_sources ms
        INNER JOIN public.sources s ON s.id = ms.source_id
        WHERE ms.model_id = $1
          AND ${sourceVisibility.clause}
        ORDER BY ms.created_at DESC
        `,
        [modelId, ...sourceVisibility.params]
    );

    return {
        ...model,
        sources
    };
}

export async function createModel(data: CreateModelData, userId: string) {
    try {
        const model = modelRepository.create({
            ...data,
            createdBy: userId,
            visibility: data.visibility ?? "institution"
        });

        return await modelRepository.save(model);
    } catch (error: any) {
        if (error.driverError?.code === "23505") {
            throw new Error("MODEL_SLUG_ALREADY_EXISTS");
        }

        if (error.driverError?.code === "23503") {
            throw new Error("MODEL_REFERENCE_NOT_FOUND");
        }

        throw error;
    }
}

export async function updateModel(modelId: string, data: UpdateModelData, userId: string, isPlatformAdmin: boolean) {
    const principal = toPrincipal(userId, isPlatformAdmin);
    const model = await findWritableModel(modelId, principal);

    try {
        modelRepository.merge(model, data);
        return await modelRepository.save(model);
    } catch (error: any) {
        if (error.driverError?.code === "23505") {
            throw new Error("MODEL_SLUG_ALREADY_EXISTS");
        }

        if (error.driverError?.code === "23503") {
            throw new Error("MODEL_REFERENCE_NOT_FOUND");
        }

        throw error;
    }
}

export async function updateModelVisibility(modelId: string, visibility: Visibility, userId: string, isPlatformAdmin: boolean) {
    const principal = toPrincipal(userId, isPlatformAdmin);
    const model = await findWritableModel(modelId, principal);

    model.visibility = visibility;

    return await modelRepository.save(model);
}

export async function reviewModel(modelId: string, reviewStatus: ReviewStatus, userId: string, isPlatformAdmin: boolean) {
    const principal = toPrincipal(userId, isPlatformAdmin);
    const model = await findWritableModel(modelId, principal);

    model.status = reviewStatus;

    if (reviewStatus === "revisado") {
        model.reviewedAt = new Date();
        model.reviewedBy = userId;
    } else {
        model.reviewedAt = null;
        model.reviewedBy = null;
    }

    return await modelRepository.save(model);
}
