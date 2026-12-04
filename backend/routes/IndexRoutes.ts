import { Router } from "express";
import { prisma } from "@seraphim/database";

export const indexRoutes = Router();

// Compartilha apenas a consulta em andamento; não armazena resultados anteriores.
let consultaBanco: Promise<boolean> | undefined;

async function consultarBanco(): Promise<boolean> {
    try {
        const resultado = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
        return resultado[0]?.ok === 1;
    } catch {
        return false;
    }
}

async function verificarProntidao(): Promise<boolean> {
    consultaBanco ??= consultarBanco().finally(() => {
        consultaBanco = undefined;
    });

    let limite: ReturnType<typeof setTimeout> | undefined;

    try {
        return await Promise.race([
            consultaBanco,
            new Promise<boolean>((resolve) => {
                limite = setTimeout(() => resolve(false), 4000);
            })
        ]);
    } finally {
        clearTimeout(limite);
    }
}

indexRoutes.get("/saude", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(200).json({
        status: "ok",
        aplicacao: "Seraphim"
    });
});

indexRoutes.get("/prontidao", async (_req, res) => {
    const disponivel = await verificarProntidao();

    res.set("Cache-Control", "no-store");
    res.status(disponivel ? 200 : 503).json({
        status: disponivel ? "ok" : "indisponivel",
        aplicacao: "Seraphim",
        banco: disponivel ? "ok" : "indisponivel"
    });
});
