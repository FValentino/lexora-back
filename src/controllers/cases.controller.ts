import type { NextFunction, Request, Response } from "express";
import { getCaseDetail } from "../services/case.service.js";
import { sendError } from "../utils/api-error.js";

export async function getCaseController(req: Request, res: Response, next: NextFunction) {
    try {
        const caseId = req.params.caseId;

        if (typeof caseId !== "string") {
            return sendError(res, 400, "INVALID_CASE_ID", "Invalid case ID");
        }

        const detail = await getCaseDetail(caseId);

        if (!detail) {
            return sendError(res, 404, "CASE_NOT_FOUND", "Case not found");
        }

        return res.status(200).json({
            ...detail,
            myRole: res.locals.caseRole,
        });
    } catch (error) {
        next(error);
    }
}
