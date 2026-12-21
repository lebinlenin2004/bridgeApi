import { Router } from "express";
import { listCategories, listActiveProducts } from "../controllers/catalogue.controller.js";
import { apiKeyAuth } from "../middlewares/apiKeyAuth.js";
import { apiQuota } from "../middlewares/apiQuota.js";

// The developer-facing commerce API, authenticated with x-api-key. Middleware is per route so that
// unknown /api paths still return a plain 404.
const router = Router();
router.get("/products", apiKeyAuth, apiQuota, listActiveProducts);
router.get("/categories", apiKeyAuth, apiQuota, listCategories);

export default router;
