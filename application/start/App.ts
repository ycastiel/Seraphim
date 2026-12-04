import express from "express";
import { indexRoutes } from "../../backend/routes/IndexRoutes.js";

export function criarApp() {
    const app = express();

    app.disable("x-powered-by");
    app.use("/api", indexRoutes);

    return app;
}
