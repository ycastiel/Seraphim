import express from "express";
import { indexRoutes } from "../../backend/routes/IndexRoutes.js";
import { rotaNaoEncontrada, tratarErro } from "../../backend/config/Erros.js";

export function criarApp() {
    const app = express();

    app.disable("x-powered-by");

    app.use("/api", express.json({
        limit: "100kb",
        inflate: false
    }));

    app.use("/api", indexRoutes);

    app.use("/api", rotaNaoEncontrada);
    app.use("/api", tratarErro);

    return app;
}