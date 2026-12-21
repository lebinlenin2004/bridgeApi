import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validateRequest.js";
import { authLimiter } from "../middlewares/rateLimiter.js";
import { requireSession } from "../middlewares/authFactory.js";
import { forgotPasswordSchema, loginSchema, registerSchema } from "../validators/auth.validator.js";

const router = Router();

router.post("/register", authLimiter, validate({ body: registerSchema }), auth.register);
router.post("/login", authLimiter, validate({ body: loginSchema }), auth.login);
router.post("/forgot-password", authLimiter, validate({ body: forgotPasswordSchema }), auth.forgotPassword);
router.get("/me", requireSession, auth.me);
router.post("/logout", requireSession, auth.logout);

export default router;
