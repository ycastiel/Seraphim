import { Router } from "express";

export const indexRoutes = Router();

indexRoutes.get("/saude", (_req, res) => {
    res.status(200).json({
        status: "ok",
        aplicacao: "Seraphim"
    });
});
