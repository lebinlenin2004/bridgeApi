import { Router } from "express";
import * as user from "../controllers/user.controller.js";
import { listCategories, listActiveProducts } from "../controllers/catalogue.controller.js";
import { getDailyUsage } from "../controllers/reporting.controller.js";
import * as account from "../controllers/account.controller.js";
import { idParams, logQuerySchema } from "../validators/account.validator.js";
import { userAuth } from "../middlewares/userAuth.js";
import { validate } from "../middlewares/validateRequest.js";
import { changePasswordSchema, updateProfileSchema } from "../validators/auth.validator.js";

const router = Router();

router.use(userAuth);
router.get("/profile", user.getProfile);
router.get("/categories", listCategories);
router.get("/products", listActiveProducts);
router.get("/usage", getDailyUsage);
router.get("/logs", validate({ query: logQuerySchema }), account.listOwnLogs);
router.get("/api-keys", account.listOwnKeys);
router.post("/api-keys", account.regenerateOwnKey);
router.delete("/api-keys/:id", validate({ params: idParams }), account.revokeOwnKey);
router.put("/profile", validate({ body: updateProfileSchema }), user.updateProfile);
router.put("/change-password", validate({ body: changePasswordSchema }), user.changePassword);

export default router;
