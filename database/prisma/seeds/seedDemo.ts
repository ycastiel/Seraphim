import { existsSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { obterAmbiente } from "../../config/Index.js";
import * as argon2 from "argon2";
import type { Transacao } from "@seraphim/database";

export const usuariosDemo = [
    { nome: "Usuário Demonstrativo", email: "ativo@seraphim.example", ativo: true },
    { nome: "Usuário Demonstrativo Inativo", email: "inativo@seraphim.example", ativo: false }
] as const;

export function obterSenhaDemo(): string {
    const senha = process.env.SERAPHIM_DEMO_SENHA;

    if (!senha || senha.trim().length < 12 || senha.length > 128) {
        throw new Error("SERAPHIM_DEMO_SENHA deve possuir de 12 a 128 caracteres.");
    }

    return senha;
}

export async function gerarHashDemo(senha: string): Promise<string> {
    return argon2.hash(senha, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
    });
}

export async function semearDemo(tx: Transacao, senha: string): Promise<void> {
    for (const usuario of usuariosDemo) {
        const existente = await tx.usuario.findUnique({
            where: { email: usuario.email },
            select: { id: true }
        });

        if (existente) {
            continue;
        }

        const senhaHash = await gerarHashDemo(senha);

        await tx.usuario.upsert({
            where: { email: usuario.email },
            update: {},
            create: { ...usuario, senhaHash }
        });
    }
}

export function prepararAmbiente(destino: "desenvolvimento" | "teste") {
    config({
        path: fileURLToPath(new URL("../../../.env", import.meta.url)),
        quiet: true
    });

    const ambiente = obterAmbiente(destino);
    obterSenhaDemo();

    console.log(`Ambiente ${destino} local verificado: ${ambiente.banco}.`);
    return ambiente;
}

async function executarSeed() {
    const ambiente = prepararAmbiente("desenvolvimento");

    if (process.argv.includes("--verificar")) {
        return;
    }

    process.env.DATABASE_URL = ambiente.url;
    const { prisma } = await import("@seraphim/database");

    try {
        const resultado = await prisma.$queryRaw<{ banco: string; schema: string }[]>`
            SELECT current_database() AS banco, current_schema() AS schema
        `;

        if (resultado[0]?.banco !== ambiente.banco || resultado[0]?.schema !== "public") {
            throw new Error("Identidade do banco incompatível com o ambiente de desenvolvimento.");
        }

        await prisma.$transaction(async (tx) => {
            await semearDemo(tx, obterSenhaDemo());
        });

        console.log("Seed demo concluída. Contas existentes preservadas.");
    } finally {
        await prisma.$disconnect();
    }
}

// Importar a seed em um teste não executa a rotina de desenvolvimento.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
    try {
        await executarSeed();
    } catch {
        console.error("Falha na seed demo ou na validação do ambiente. Confira o banco, a senha e as migrations.");
        process.exitCode = 1;
    }
}
