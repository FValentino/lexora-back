import { z } from "zod";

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
