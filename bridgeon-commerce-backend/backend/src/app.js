import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { parse as parseYaml } from "yaml";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { env } from "./config/environment.js";
import { sanitize } from "./middlewares/sanitize.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import userRoutes from "./routes/user.routes.js";
import publicRoutes from "./routes/public.routes.js";

const app = express();
app.use("/catalogue-images", express.static(fileURLToPath(new URL("./public/catalogue-images/", import.meta.url))));
app.use("/uploads", express.static(fileURLToPath(new URL("./public/uploads/", import.meta.url))));

if (env.isProduction) app.set("trust proxy", 1); // correct client IPs behind a load balancer
app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.clientUrls.includes(origin)), // no origin = curl/server-to-server
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-api-key"],
  })
);
if (!env.isTest) app.use(morgan(env.isProduction ? "combined" : "dev")); // morgan's formats don't log headers or bodies
app.use(express.json({ limit: "100kb" }));
app.use(sanitize);

app.get("/health", (_req, res) => res.json({ success: true, message: "OK", data: { uptime: process.uptime() } }));

// Internal OpenAPI reference for developers; per-user documentation arrives in Milestone 8.
if (!env.isProduction) {
  const spec = parseYaml(readFileSync(fileURLToPath(new URL("./docs/openapi.yaml", import.meta.url)), "utf8"));
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
}

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/user", userRoutes);
app.use("/api", publicRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
