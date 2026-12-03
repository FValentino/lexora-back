import type { RequestHandler } from "express";

import {
    getSources,
    createSource,
    getSourceById,
    updateSource,
    deleteSource
} from "../services/sources.service.js";
import { parsePagination } from "../services/pagination.js";
import { sendError } from "../utils/api-error.js";

export const listSources: RequestHandler = async (req, res) => {
    try {
        const { page, limit } = parsePagination(req.query);
        const type = typeof req.query.type === "string" ? req.query.type : undefined;
        const q = typeof req.query.q === "string" ? req.query.q : undefined;

        const result = await getSources({ page, limit, type, q, principal: res.locals.principal });

        res.status(200).json({ data: result });
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al obtener las fuentes");
    }
};

export const createSourceController: RequestHandler = async (req, res) => {
    try {
        const result = await createSource({
            ...req.body,
            userId: res.locals.userId,
            principal: res.locals.principal
        });

        if ("exists" in result && result.exists) {
            sendError(res, 409, "SOURCE_EXISTS", "Ya existe una fuente con esa URL", {
                existing: result.source,
            });
            return;
        }

        res.status(201).json({ data: result });
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al crear la fuente");
    }
};

export const getSource: RequestHandler = async (req, res) => {
    try {
        const sourceId = req.params.sourceId as string;
        const source = await getSourceById(sourceId, res.locals.principal);

        if (!source) {
            sendError(res, 404, "SOURCE_NOT_FOUND", "Fuente no encontrada");
            return;
        }

        res.status(200).json({ data: source });
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al obtener la fuente");
    }
};

export const editSource: RequestHandler = async (req, res) => {
    try {
        const sourceId = req.params.sourceId as string;
        const source = await updateSource(sourceId, req.body, res.locals.principal);

        if (!source) {
            sendError(res, 404, "SOURCE_NOT_FOUND", "Fuente no encontrada");
            return;
        }

        if ("forbidden" in source && source.forbidden) {
            sendError(res, 403, "SOURCE_FORBIDDEN", "No tenés permisos para editar esta fuente");
            return;
        }

        if ("exists" in source && source.exists) {
            sendError(res, 409, "SOURCE_EXISTS", "Ya existe una fuente con esa URL", {
                existing: source.source,
            });
            return;
        }

        res.status(200).json({ data: source });
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al actualizar la fuente");
    }
};

export const removeSource: RequestHandler = async (req, res) => {
    try {
        const sourceId = req.params.sourceId as string;
        const result = await deleteSource(sourceId, res.locals.principal);

        if ("forbidden" in result && result.forbidden) {
            sendError(res, 403, "SOURCE_FORBIDDEN", "No tenés permisos para eliminar esta fuente");
            return;
        }

        if ("inUse" in result && result.inUse) {
            sendError(res, 409, "SOURCE_IN_USE", "La fuente está asociada a uno o más modelos");
            return;
        }

        if (!("deleted" in result) || !result.deleted) {
            sendError(res, 404, "SOURCE_NOT_FOUND", "Fuente no encontrada");
            return;
        }

        res.status(204).send();
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al eliminar la fuente");
    }
};
