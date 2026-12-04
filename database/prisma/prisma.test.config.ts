import { defineConfig } from "prisma/config";
import { obterAmbiente } from "./seeds/AmbienteDemo.mjs";

const ambiente = obterAmbiente("teste");

export default defineConfig({
    schema: "schema.prisma",
    migrations: {
        path: "migrations"
    },
    datasource: {
        url: ambiente.url
    }
});
