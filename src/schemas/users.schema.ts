import { z } from "zod";

export const createUserSchema = z.object({
    full_name: z.string().min(1).max(150),
    email: z.email({ error: "Email inválido" }),
    password: z.string().min(8, { error: "La contraseña debe tener al menos 8 caracteres" }),
    role: z.enum(["user", "admin"]).optional().default("user"),
    jurisdictionId: z.uuid({ error: "jurisdictionId debe ser un UUID" }).nullable().optional(),
});

export const updateUserStatusSchema = z.object({
    is_active: z.boolean(),
});

export type CreateUserDTO = z.infer<typeof createUserSchema>;
export type UpdateUserStatusDTO = z.infer<typeof updateUserStatusSchema>;
