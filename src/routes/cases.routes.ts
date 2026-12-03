import { Router } from "express";
import type { Router as ExpressRouter } from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { verifyCaseMembership } from "../middlewares/verifyCaseMembership.js";
import { getCaseController } from "../controllers/cases.controller.js";

const router: ExpressRouter = Router();

router.use(authenticate);
router.get("/:caseId", verifyCaseMembership, getCaseController);

export default router;
