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
