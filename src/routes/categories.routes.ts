
import { Router } from "express";
import type { Router as ExpressRouter } from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";

import {
    getCategoriesController,
    createCategoryController,
    updateCategoryController
} from "../controllers/categories.controller.js";

const router: ExpressRouter = Router();

router.use(authenticate);

router.get("/", getCategoriesController);
router.post("/", authorize, createCategoryController);
router.patch("/:categoryId", authorize, updateCategoryController);

export default router;
