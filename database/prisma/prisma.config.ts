import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";
import { obterAmbiente, obterUrlBanco } from "../config/Index.ts";

config({
    path: fileURLToPath(new URL("../../.env", import.meta.url)),
    quiet: true
});

const comando = process.env.npm_lifecycle_event;
const teste = comando === "prisma:migrate:test" || comando === "prisma:status:test";
const reset = comando === "prisma:reset" || process.argv.includes("reset");
const migrations = fileURLToPath(new URL("./migrations/", import.meta.url));
let url: string;

if (teste || reset) {
    if (teste && reset) {
        throw new Error("Reset não permitido pelo comando de migração de testes.");
    }

    const ambiente = obterAmbiente(teste ? "teste" : "desenvolvimento");
    url = ambiente.url;

    if (teste) {
        const possuiMigration = existsSync(migrations) && readdirSync(migrations, { withFileTypes: true })
            .some((entrada) => entrada.isDirectory() && existsSync(join(migrations, entrada.name, "migration.sql")));

        if (!possuiMigration) {
            throw new Error("Nenhuma migration SQL encontrada em database/prisma/migrations. Restaure as migrations existentes.");
        }
    }

    console.log(`Banco selecionado: ${ambiente.banco}.`);
} else {
    url = obterUrlBanco();
}

export default defineConfig({
    schema: fileURLToPath(new URL("./schema.prisma", import.meta.url)),
    migrations: {
        path: migrations
    },
    datasource: {
        url
    }
});
