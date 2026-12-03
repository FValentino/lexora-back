import { Router } from "express";
import {
    listSources,
    createSourceController,
    getSource,
    editSource,
    removeSource
} from "../controllers/sources.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import { createSourceSchema, updateSourceSchema } from "../schemas/sources.schema.js";

const router: Router = Router();

router.use(authenticate);

router.get("/", listSources);
router.post("/", validate(createSourceSchema), createSourceController);
router.get("/:sourceId", getSource);
router.patch("/:sourceId", validate(updateSourceSchema), editSource);
router.delete("/:sourceId", removeSource);

export default router;