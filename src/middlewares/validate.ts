import type { NextFunction, Response, Request } from "express";
import { z } from "zod";
import { sendError } from "../utils/api-error.js";
export function validate(schema: z.ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            const details = result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }));

            return sendError(res, 400, "VALIDATION_ERROR", "Invalid request data", details);
        }

        req.body = result.data;
        next();
    }
}