import { z } from "zod";

const sourceTypes = ["legislacion", "jurisprudencia", "doctrina", "link", "bibliografia"] as const;
const sourceVisibility = ["institution", "private"] as const;

export const createSourceSchema = z.object({
    type: z.enum(sourceTypes),
    title: z.string().trim().min(1).max(300),
    issuer: z.string().max(200).nullable().optional(),
    url: z.url().nullable().optional(),
    jurisdictionId: z.uuid().nullable().optional(),
    publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    notes: z.string().nullable().optional(),
    visibility: z.enum(sourceVisibility).optional(),
});

export const updateSourceSchema = z.object({
    title: z.string().trim().min(1).max(300).optional(),
    url: z.url().nullable().optional(),
    type: z.enum(sourceTypes).optional(),
});
