import type { Response } from "express";

export function sendError(
    res: Response,
    status: number,
    code: string,
    message: string,
    details?: unknown,
): Response {
    const body: { error: { code: string; message: string; details?: unknown } } = {
        error: { code, message },
    };

    if (details !== undefined) {
        body.error.details = details;
    }

    return res.status(status).json(body);
}
