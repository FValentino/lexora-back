import type { Request, Response } from "express";
import { getUsers, createUser, activateUser, deactivateUser, updateUserStatus } from "../services/users.service.js";
import { sendError } from "../utils/api-error.js";

export async function listUsers(req: Request, res: Response) {
    try {
        const { page, limit, search, active } = req.query;

        const result = await getUsers({
            page: Number(page) || 1,
            limit: Number(limit) || 10,
            ...(typeof search === "string" && { search }),
            ...(typeof active === "string" && { active: active === "true" })
        });

        return res.status(200).json(result);

    } catch (error) {
        console.error(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al obtener los usuarios");
    }
}

export async function registerUser(req: Request, res: Response) {
    try {
        const user = await createUser(req.body);

        return res.status(201).json({
            message: "Usuario creado correctamente",
            user
        });

    } catch (error) {
        if (error instanceof Error && error.message === "El email ya está registrado") {
            return sendError(res, 409, "EMAIL_ALREADY_REGISTERED", error.message);
        }

        console.error(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al crear el usuario");
    }
}

export async function disableUser(req: Request, res: Response) {
    try {
        const { id } = req.params;

        if (typeof id !== "string") {
            return sendError(res, 400, "INVALID_USER_ID", "ID de usuario inválido");
        }

        const user = await deactivateUser(id, res.locals.userId);

        return res.status(200).json({
            message: "Usuario desactivado correctamente",
            user
        });

    } catch (error) {
        if (error instanceof Error && error.message === "CANNOT_DEACTIVATE_SELF") {
            return sendError(res, 422, "CANNOT_DEACTIVATE_SELF", "You cannot deactivate your own account");
        }

        if (error instanceof Error && error.message === "Usuario no encontrado") {
            return sendError(res, 404, "USER_NOT_FOUND", error.message);
        }

        console.error(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al desactivar el usuario");
    }
}

export async function enableUser(req: Request, res: Response) {
    try {
        const { id } = req.params;

        if (typeof id !== "string") {
            return sendError(res, 400, "INVALID_USER_ID", "ID de usuario inválido");
        }

        const user = await activateUser(id);

        return res.status(200).json({
            message: "Usuario activado correctamente",
            user
        });

    } catch (error) {
        if (error instanceof Error && error.message === "Usuario no encontrado") {
            return sendError(res, 404, "USER_NOT_FOUND", error.message);
        }

        console.error(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al activar el usuario");
    }
}

export async function updateUserStatusController(req: Request, res: Response) {
    try {
        const { id } = req.params;

        if (typeof id !== "string") {
            return sendError(res, 400, "INVALID_USER_ID", "ID de usuario inválido");
        }

        const user = await updateUserStatus(id, req.body.is_active, res.locals.userId);

        return res.status(200).json({
            message: req.body.is_active
                ? "Usuario activado correctamente"
                : "Usuario desactivado correctamente",
            user
        });
    } catch (error) {
        if (error instanceof Error && error.message === "CANNOT_DEACTIVATE_SELF") {
            return sendError(res, 422, "CANNOT_DEACTIVATE_SELF", "You cannot deactivate your own account");
        }

        if (error instanceof Error && error.message === "Usuario no encontrado") {
            return sendError(res, 404, "USER_NOT_FOUND", error.message);
        }

        console.error(error);

        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al actualizar el estado del usuario");
    }
}
