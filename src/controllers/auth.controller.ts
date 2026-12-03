import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { changePassword, getCurrentUser, invalidateSessions, loginUser } from "../services/auth.service.js";
import { sessionCookieClearOptions, sessionCookieOptions, verifySession } from "../services/session.service.js";
import { sendError } from "../utils/api-error.js";

function isProduction(): boolean {
    return env.NODE_ENV === "production";
}

export async function login(req: Request, res: Response) {
    try {
        const { email, password } = req.body;

        const result = await loginUser({ email, password });

        res.cookie("lexora_session", result.token, sessionCookieOptions(isProduction()));

        return res.status(200).json({
            message: "Login exitoso",
            user: result.user,
        });
    }
    catch (error) {
        if (error instanceof Error && error.message === "Credenciales inválidas") {
            return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid email or password");
        }

        console.log(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error interno del servidor");
    }
}

export async function getMe(_req: Request, res: Response) {
    try {
        const userId = res.locals.userId;
        const user = await getCurrentUser(userId);

        return res.status(200).json(user);
    } catch (error) {
        if (error instanceof Error && error.message === "Usuario no encontrado") {
            return sendError(res, 401, "UNAUTHORIZED", "La sesión ya no es válida");
        }

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error interno del servidor");
    }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
    try {
        const token = req.cookies?.lexora_session;
        const payload = typeof token === "string" ? verifySession(token, env.JWT_SECRET) : null;

        if (payload) {
            await invalidateSessions(payload.userId);
        }

        res.clearCookie("lexora_session", sessionCookieClearOptions(isProduction()));

        return res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export async function changePasswordController(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = res.locals.userId;

        await changePassword(userId, req.body);

        return res.status(204).send();
    } catch (error) {
        if (error instanceof Error && error.message === "La contraseña actual es incorrecta") {
            return sendError(res, 422, "INVALID_CURRENT_PASSWORD", "Current password is incorrect");
        }

        next(error);
    }
}
