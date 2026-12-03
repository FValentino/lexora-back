import { z } from "zod";

export const createModelSchema = z.object({
    title: z.string().min(1).max(200),
    slug: z.string().min(1).max(220),
    summary: z.string().min(1),
    purpose: z.string().min(1),
    contentMd: z.string().min(1),
    whenToUse: z.string().nullable().optional(),
    limitations: z.string().nullable().optional(),
    requirements: z.string().nullable().optional(),
    documentation: z.string().nullable().optional(),
    visibility: z.enum(["institution", "private"]).optional(),
    categoryId: z.uuid().nullable().optional(),
    jurisdictionId: z.uuid().nullable().optional(),
});

export const updateModelSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    slug: z.string().min(1).max(220).optional(),
    summary: z.string().min(1).optional(),
    purpose: z.string().min(1).optional(),
    contentMd: z.string().min(1).optional(),
    whenToUse: z.string().nullable().optional(),
    limitations: z.string().nullable().optional(),
    requirements: z.string().nullable().optional(),
    documentation: z.string().nullable().optional(),
    categoryId: z.uuid().nullable().optional(),
    jurisdictionId: z.uuid().nullable().optional(),
});

export const updateModelVisibilitySchema = z.object({
    visibility: z.enum(["institution", "private"]),
});

export const reviewModelSchema = z.object({
    status: z.enum(["borrador", "pendiente_revision", "revisado", "requiere_actualizacion"]),
});
