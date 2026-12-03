import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { getSessionUser } from "../services/auth.service.js";
import { sessionVersionMatches, verifySession } from "../services/session.service.js";
import { sendError } from "../utils/api-error.js";

function unauthorized(res: Response, code: string, message: string) {
    return sendError(res, 401, code, message);
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies?.lexora_session;

        if (!token) {
            return unauthorized(res, "UNAUTHORIZED", "No estás autenticado");
        }

        const payload = verifySession(token, env.JWT_SECRET);

        if (!payload) {
            return unauthorized(res, "INVALID_TOKEN", "Token inválido o expirado");
        }

        const user = await getSessionUser(payload.userId);

        if (!user || !user.isActive) {
            return unauthorized(res, "UNAUTHORIZED", "La sesión ya no es válida");
        }

        if (!sessionVersionMatches(payload.sessionVersion, user.sessionVersion)) {
            return unauthorized(res, "SESSION_REVOKED", "La sesión fue revocada");
        }

        res.locals.userId = user.id;
        res.locals.isPlatformAdmin = user.isPlatformAdmin;
        res.locals.principal = {
            userId: user.id,
            isPlatformAdmin: user.isPlatformAdmin,
        };

        next();
    } catch (error) {
        next(error);
    }
};
