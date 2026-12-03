import { Router } from "express";
import { Router as ExpressRouter} from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import { createUserSchema, updateUserStatusSchema } from "../schemas/users.schema.js";
import { listUsers, registerUser, enableUser, disableUser, updateUserStatusController } from "../controllers/users.controller.js";

const router: ExpressRouter = Router();

router.use(authenticate);
router.use(authorize);

router.get('/', listUsers);

router.post('/', validate(createUserSchema), registerUser);

router.patch("/:id/activate", enableUser);

router.patch("/:id/deactivate", disableUser);

router.patch("/:id/status", validate(updateUserStatusSchema), updateUserStatusController);


export default router;