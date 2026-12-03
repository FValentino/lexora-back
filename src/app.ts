
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import usersRoutes from "./routes/users.routes.js";
import modelsRoutes from "./routes/models.routes.js";
import categoriesRoutes from "./routes/categories.routes.js";
import jurisdictionsRoutes from "./routes/jurisdictions.routes.js";
import sourcesRoutes from "./routes/sources.routes.js";
import casesRoutes from "./routes/cases.routes.js";
import { sendError } from "./utils/api-error.js";
const app: Express = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/models", modelsRoutes);
app.use("/api/v1/categories", categoriesRoutes);
app.use("/api/v1/jurisdictions", jurisdictionsRoutes);
app.use("/api/v1/sources", sourcesRoutes);
app.use("/api/v1/cases", casesRoutes);

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Error no controlado:", error);

    if (res.headersSent) {
        return;
    }

    sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error interno del servidor");
});

export default app;
