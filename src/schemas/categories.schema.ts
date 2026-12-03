import { z } from "zod";

export const createCategorySchema = z.object({
    name: z.string().trim().min(1).max(150),
    slug: z.string().trim().min(1).max(150),
    kind: z.enum(["rama", "tramite", "tipo"]),
    parentId: z.uuid().nullable().optional(),
});

export const updateCategorySchema = z.object({
    name: z.string().trim().min(1).max(150).optional(),
});
