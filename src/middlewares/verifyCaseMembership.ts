import type { Request, Response, NextFunction } from "express";
import { canReadCase } from "../services/authorization.service.js";
import { getCaseMembershipRole } from "../services/case.service.js";
import { sendError } from "../utils/api-error.js";

export async function verifyCaseMembership(req: Request, res: Response, next: NextFunction) {
    try {
        const principal = res.locals.principal;
        const caseId = req.params.caseId;

        if (!principal) {
            return sendError(res, 401, "UNAUTHORIZED", "No estás autenticado");
        }

        if (!caseId || typeof caseId !== "string") {
            return sendError(res, 400, "INVALID_CASE_ID", "Invalid case ID");
        }

        const role = await getCaseMembershipRole(caseId, principal.userId);

        if (!canReadCase(principal, role)) {
            return sendError(res, 404, "CASE_NOT_FOUND", "Case not found");
        }

        res.locals.caseRole = role;

        next();
    } catch (error) {
        next(error);
    }
}
