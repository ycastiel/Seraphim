import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import * as argon2 from "argon2";
import type { Transacao } from "@seraphim/database";
import { gerarHashDemo, obterSenhaDemo, prepararAmbiente, semearDemo, usuariosDemo } from "../prisma/seeds/seedDemo.js";

// Seleciona explicitamente a URL de testes antes de instanciar o Client.
const ambiente = prepararAmbiente("teste");
process.env.DATABASE_URL = ambiente.url;
const { prisma } = await import("@seraphim/database");
const senha = obterSenhaDemo();
const senhaHash = await gerarHashDemo(senha);

function conta() {
    return {
        nome: "Conta temporária de teste",
        email: `${randomUUID()}@teste.seraphim.example`,
        senhaHash
    };
}

function sessao(usuarioId: string) {
    return {
        usuarioId,
        refreshTokenHash: randomUUID(),
        expiraEm: new Date(Date.now() + 60_000)
    };
}

function codigoPrisma(codigo: string) {
    return (erro: unknown): boolean => {
        return typeof erro === "object" && erro !== null && "code" in erro && erro.code === codigo;
    };
}

// Cada caso de escrita tem sua própria transação. O erro sentinela provoca rollback.
async function comRollback(executar: (tx: Transacao) => Promise<void>) {
    const rollback = new Error("Rollback intencional do teste");

    try {
        await prisma.$transaction(async (tx) => {
            await executar(tx);
            throw rollback;
        });
    } catch (erro) {
        if (erro !== rollback) {
            throw erro;
        }
    }
}

after(async () => {
    await prisma.$disconnect();
});

async function verificarIdentidadeBanco() {
    const resultado = await prisma.$queryRaw<{ banco: string; schema: string; ok: number }[]>`
        SELECT current_database() AS banco, current_schema() AS schema, 1 AS ok
    `;

    assert.equal(resultado[0]?.banco, ambiente.banco);
    assert.equal(resultado[0]?.schema, "public");
    assert.equal(resultado[0]?.ok, 1);
}

before(async () => {
    // Não realizar nenhuma escrita antes de conferir o destino real da conexão.
    await verificarIdentidadeBanco();

    const tabelas = await prisma.$queryRaw<{ usuario: boolean; sessao: boolean }[]>`
        SELECT
            to_regclass('public."Usuario"') IS NOT NULL AS usuario,
            to_regclass('public."Sessao"') IS NOT NULL AS sessao
    `;

    assert.ok(
        tabelas[0]?.usuario && tabelas[0]?.sessao,
        "Tabelas Usuario ou Sessao ausentes no banco de testes. Confira npm run prisma:migrate:test e as migrations locais."
    );

    await prisma.$transaction(async (tx) => {
        await semearDemo(tx, senha);
    });
});

test("Conexão e identidade do banco de testes", async () => {
    await verificarIdentidadeBanco();
});

test("Seed inicial: contas fictícias, estados e hashes Argon2id válidos", async () => {
    for (const demo of usuariosDemo) {
        const usuario = await prisma.usuario.findUniqueOrThrow({ where: { email: demo.email } });
        assert.equal(usuario.ativo, demo.ativo);
        assert.ok(usuario.senhaHash.startsWith("$argon2id$"));
        assert.ok(await argon2.verify(usuario.senhaHash, senha));
    }
});

test("Reexecutar a seed preserva IDs, hashes e estados existentes", async () => {
    await comRollback(async (tx) => {
        const emails = usuariosDemo.map((usuario) => usuario.email);
        const consultar = () => tx.usuario.findMany({
            where: { email: { in: emails } },
            orderBy: { email: "asc" },
            select: { id: true, email: true, senhaHash: true, ativo: true, atualizadoEm: true }
        });

        const antes = await consultar();
        assert.equal(antes.length, usuariosDemo.length);
        await semearDemo(tx, senha);
        await semearDemo(tx, senha);
        const depois = await consultar();
        assert.equal(depois.length, antes.length);
        for (const [indice, anterior] of antes.entries()) {
            const atual = depois[indice];
            assert.ok(atual.id === anterior.id && atual.email === anterior.email);
            assert.ok(atual.senhaHash === anterior.senhaHash);
            assert.equal(atual.ativo, anterior.ativo);
            assert.equal(atual.atualizadoEm.getTime(), anterior.atualizadoEm.getTime());
        }
    });
});

test("Criação de usuário e sessão; UUID, defaults e relação 1:N", async () => {
    const dados = conta();

    await comRollback(async (tx) => {
        const usuario = await tx.usuario.create({ data: dados });
        assert.match(usuario.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
        assert.equal(usuario.ativo, true);
        assert.ok(usuario.criadoEm instanceof Date);
        assert.ok(usuario.atualizadoEm instanceof Date);
        const primeira = await tx.sessao.create({ data: sessao(usuario.id) });
        assert.equal(primeira.revogadaEm, null);
        await tx.sessao.create({ data: sessao(usuario.id) });
        assert.equal(await tx.sessao.count({ where: { usuarioId: usuario.id } }), 2);
    });

    assert.equal(await prisma.usuario.count({ where: { email: dados.email } }), 0);
});

test("Email duplicado é rejeitado (P2002)", async () => {
    await assert.rejects(comRollback(async (tx) => {
        const dados = conta();
        await tx.usuario.create({ data: dados });
        await tx.usuario.create({ data: dados });
    }), codigoPrisma("P2002"));
});

test("Hash de refresh token duplicado é rejeitado (P2002)", async () => {
    await assert.rejects(comRollback(async (tx) => {
        const usuario = await tx.usuario.create({ data: conta() });
        const dados = sessao(usuario.id);
        await tx.sessao.create({ data: dados });
        await tx.sessao.create({ data: dados });
    }), codigoPrisma("P2002"));
});

test("Sessão sem usuário correspondente é rejeitada (P2003)", async () => {
    await assert.rejects(comRollback(async (tx) => {
        await tx.sessao.create({ data: sessao(randomUUID()) });
    }), codigoPrisma("P2003"));
});

test("Exclusão de usuário remove sessões em cascata", async () => {
    await comRollback(async (tx) => {
        const usuario = await tx.usuario.create({ data: conta() });
        const registro = await tx.sessao.create({ data: sessao(usuario.id) });
        await tx.usuario.delete({ where: { id: usuario.id } });
        assert.equal(await tx.sessao.findUnique({ where: { id: registro.id } }), null);
    });
});
