import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const executar = promisify(execFile);
const main = fileURLToPath(new URL("../../application/start/Main.js", import.meta.url));
// node:test executa cada arquivo em processo separado. Nenhuma conexão real é alterada.
const urlIndisponivel = "postgresql://teste:teste@127.0.0.1:1/Seraphim_test";

test("Banco indisponível: saúde 200, prontidão 503 e resposta sanitizada", async () => {
    process.env.DATABASE_URL = urlIndisponivel;
    const { prisma } = await import("@seraphim/database");
    const { criarApp } = await import("../../application/start/App.js");
    const servidor = createServer(criarApp());

    try {
        servidor.listen(0, "127.0.0.1");
        await once(servidor, "listening");
        const endereco = servidor.address();
        assert.ok(endereco && typeof endereco !== "string");
        const base = `http://127.0.0.1:${endereco.port}`;
        const opcoes = () => ({ headers: { Connection: "close" }, signal: AbortSignal.timeout(8000) });

        const saude = await fetch(`${base}/api/saude`, opcoes());
        assert.equal(saude.status, 200);
        assert.deepEqual(await saude.json(), { status: "ok", aplicacao: "Seraphim" });

        const prontidao = await fetch(`${base}/api/prontidao`, opcoes());
        assert.equal(prontidao.status, 503);
        assert.equal(prontidao.headers.get("cache-control"), "no-store");
        assert.deepEqual(await prontidao.json(), { status: "indisponivel", aplicacao: "Seraphim", banco: "indisponivel" });

        const aposFalha = await fetch(`${base}/api/saude`, opcoes());
        assert.equal(aposFalha.status, 200);
        await aposFalha.json();
    } finally {
        try {
            if (servidor.listening) {
                await new Promise<void>((resolve, reject) => {
                    servidor.close((erro) => erro ? reject(erro) : resolve());
                    servidor.closeAllConnections();
                });
            }
        } finally {
            await prisma.$disconnect();
        }
    }
});

async function conferirFalhaInicializacao(porta: string, url: string, mensagem: string) {
    await assert.rejects(
        executar(process.execPath, [main], {
            env: { ...process.env, PORT: porta, DATABASE_URL: url },
            timeout: 8000
        }),
        (erro: unknown) => {
            assert.ok(erro instanceof Error);
            assert.ok("code" in erro && erro.code === 1);
            assert.ok("stderr" in erro && typeof erro.stderr === "string");
            assert.ok(erro.stderr.includes(mensagem));
            return true;
        }
    );
}

test("Main compilado: PORT inválida impede inicialização", async () => {
    await conferirFalhaInicializacao("0", urlIndisponivel, "PORT deve ser um número inteiro entre 1 e 65535.");
});

test("Main compilado: DATABASE_URL ausente impede inicialização", async () => {
    await conferirFalhaInicializacao("3000", "", "DATABASE_URL ausente ou inválida.");
});
