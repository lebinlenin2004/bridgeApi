import { Router, raw } from "express";
import * as auth from "../controllers/auth.controller.js";
import * as admin from "../controllers/admin.controller.js";
import * as catalogue from "../controllers/catalogue.controller.js";
import { uploadImage } from "../controllers/image.controller.js";
import { adminAuth } from "../middlewares/adminAuth.js";
import { validate } from "../middlewares/validateRequest.js";
import { authLimiter } from "../middlewares/rateLimiter.js";
import { loginSchema } from "../validators/auth.validator.js";

const router = Router();

// Public: login only. There is deliberately no admin registration endpoint (use `npm run seed:admin`).
router.post("/login", authLimiter, validate({ body: loginSchema }), auth.adminLogin);

// Everything below requires an admin token.
router.use(adminAuth);
router.get("/profile", admin.getProfile);
router.post("/logout", auth.logout);
router.post("/images", raw({ type: ["image/png", "image/jpeg", "image/webp"], limit: "5mb" }), uploadImage);
router.get("/dashboard", catalogue.dashboard);
router.get("/categories", catalogue.listCategories);
router.post("/categories", catalogue.saveCategory);
router.put("/categories/:id", catalogue.saveCategory);
router.delete("/categories/:id", catalogue.deleteCategory);
router.get("/products", catalogue.listProducts);
router.post("/products", catalogue.saveProduct);
router.put("/products/:id", catalogue.saveProduct);
router.delete("/products/:id", catalogue.deleteProduct);
router.get("/users", catalogue.listUsers);
router.get("/analytics", catalogue.usage);

export default router;
