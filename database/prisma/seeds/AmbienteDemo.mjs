import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

export function obterAmbiente(destino) {
    config({
        path: fileURLToPath(new URL("../../../.env", import.meta.url)),
        quiet: true
    });

    if (process.env.NODE_ENV === "production") {
        throw new Error("Operações demo e de teste proibidas em produção.");
    }

    if (destino !== "desenvolvimento" && destino !== "teste") {
        throw new Error("Destino de banco não reconhecido.");
    }

    const teste = destino === "teste";
    const variavel = teste ? "DATABASE_URL_TEST" : "DATABASE_URL";
    const esperado = teste ? "seraphim_test" : "seraphim";
    const valor = process.env[variavel];

    if (!valor?.trim()) {
        throw new Error(`${variavel} não configurada. Nenhum banco alternativo será utilizado.`);
    }

    let url;
    let banco;

    try {
        url = new URL(valor);
        banco = decodeURIComponent(url.pathname.slice(1));
    } catch {
        throw new Error(`${variavel} inválida.`);
    }

    if (!["postgresql:", "postgres:"].includes(url.protocol)) {
        throw new Error("Protocolo de banco inválido.");
    }

    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        throw new Error("Operação permitida apenas no PostgreSQL local.");
    }

    if (banco.toLowerCase() !== esperado) {
        throw new Error(`${variavel} deve apontar para o banco ${teste ? "Seraphim_test" : "Seraphim"}.`);
    }

    if (url.port && url.port !== "5432") {
        throw new Error("Porta não prevista para esta operação.");
    }

    if (url.hash || url.searchParams.getAll("schema").length > 1) {
        throw new Error("Parâmetros de conexão não previstos.");
    }

    for (const [chave, parametro] of url.searchParams) {
        if (chave !== "schema" || parametro !== "public") {
            throw new Error("Parâmetros de conexão não previstos.");
        }
    }

    return { url: valor, banco };
}

export async function verificarAmbiente(destino) {
    const ambiente = obterAmbiente(destino);

    if (!existsSync(new URL("./seedDemo.ts", import.meta.url))) {
        throw new Error("seedDemo.ts ainda não existe.");
    }

    const senha = process.env.SERAPHIM_DEMO_SENHA;

    if (!senha || senha.trim().length < 12 || senha.length > 128) {
        throw new Error("Configure SERAPHIM_DEMO_SENHA (12 a 128 caracteres, sem espaços apenas).");
    }

    try {
        await import("argon2");
    } catch {
        throw new Error("Argon2 indisponível. Confira a instalação e seus scripts de instalação.");
    }

    console.log(`Ambiente ${destino} local verificado: ${ambiente.banco}.`);
    return ambiente;
}
