import type { RequestHandler } from "express";
import {
    getModelSources,
    associateSourceToModel,
    disassociateSourceFromModel
} from "../services/model-sources.service.js";
import { sendError } from "../utils/api-error.js";

const ERROR_MESSAGES: Record<string, string> = {
    MODEL_NOT_FOUND: "Modelo no encontrado",
    SOURCE_NOT_FOUND: "Fuente no encontrada",
    MODEL_FORBIDDEN: "No tenés permisos para modificar las fuentes del modelo",
    SOURCE_ALREADY_ASSOCIATED: "La fuente ya está asociada al modelo",
    ASSOCIATION_NOT_FOUND: "La fuente no está asociada al modelo",
};

function sendResultError(
    res: Parameters<typeof sendError>[0],
    status: number,
    code: string,
) {
    return sendError(res, status, code, ERROR_MESSAGES[code] ?? "Request failed");
}

export const listModelSources: RequestHandler = async (req, res) => {
    try {
        const modelId = req.params.modelId as string;

        const result = await getModelSources(modelId, res.locals.principal);

        if (result.error === "MODEL_NOT_FOUND") {
            sendResultError(res, 404, result.error);
            return;
        }

        res.status(200).json(result);
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al obtener las fuentes del modelo");
    }
};

export const associateSource: RequestHandler = async (req, res) => {
    try {
        const modelId = req.params.modelId as string;
        const sourceId = req.body?.sourceId;

        if (typeof sourceId !== "string") {
            sendError(res, 422, "VALIDATION_ERROR", "Invalid request data", [
                { field: "sourceId", message: "sourceId es obligatorio" },
            ]);
            return;
        }

        const result = await associateSourceToModel(
            modelId,
            sourceId,
            res.locals.principal
        );

        if (result.error === "MODEL_NOT_FOUND" || result.error === "SOURCE_NOT_FOUND") {
            sendResultError(res, 404, result.error);
            return;
        }

        if (result.error === "MODEL_FORBIDDEN") {
            sendResultError(res, 403, result.error);
            return;
        }

        if (result.error === "SOURCE_ALREADY_ASSOCIATED") {
            sendResultError(res, 409, result.error);
            return;
        }

        if (!("source" in result)) {
            sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al asociar la fuente");
            return;
        }

        res.status(201).json(result.source);
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al asociar la fuente");
    }
};

export const disassociateSource: RequestHandler = async (req, res) => {
    try {
        const modelId = req.params.modelId as string;
        const sourceId = req.params.sourceId as string;

        const result = await disassociateSourceFromModel(
            modelId,
            sourceId,
            res.locals.principal
        );

        if (result.error === "MODEL_NOT_FOUND" || result.error === "SOURCE_NOT_FOUND" || result.error === "ASSOCIATION_NOT_FOUND") {
            sendResultError(res, 404, result.error);
            return;
        }

        if (result.error === "MODEL_FORBIDDEN") {
            sendResultError(res, 403, result.error);
            return;
        }

        res.status(204).send();
    } catch (error) {
        console.error(error);
        sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al desasociar la fuente");
    }
};
