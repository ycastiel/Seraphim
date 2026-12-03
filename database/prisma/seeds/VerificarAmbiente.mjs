import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({
    path: fileURLToPath(new URL("../../../.env", import.meta.url))
});

function verificarAmbiente() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Reset e seed demo proibidos em produção.");
    }

    const valor = process.env.DATABASE_URL;

    if (!valor?.trim()) {
        throw new Error("DATABASE_URL não configurada.");
    }

    const url = new URL(valor);

    if (!["postgresql:", "postgres:"].includes(url.protocol)) {
        throw new Error("Protocolo de banco inválido.");
    }

    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        throw new Error("Operação demo permitida apenas no PostgreSQL local.");
    }

    if (url.pathname !== "/seraphim_dev") {
        throw new Error("Operação demo permitida apenas no banco seraphim_dev.");
    }

    for (const [chave, valor] of url.searchParams) {
        if (chave !== "schema" || valor !== "public") {
            throw new Error("Parâmetros de conexão não previstos para reset/seed demo.");
        }
    }

    if (!existsSync(new URL("./seedDemo.ts", import.meta.url))) {
        throw new Error("seedDemo.ts ainda não existe. Nenhum reset foi iniciado por este comando.");
    }
}

verificarAmbiente();
console.log("Ambiente demo local verificado: seraphim_dev.");
