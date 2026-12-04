import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import { obterAmbiente } from "../../database/config/Index.js";

// Sem fallback para desenvolvimento. O guard existente não instancia Prisma.
const ambiente = obterAmbiente("teste");
process.env.DATABASE_URL = ambiente.url;
const { prisma } = await import("@seraphim/database");
let servidor: Server | undefined;
let base: string;

before(async () => {
    const resultado = await prisma.$queryRaw<{ banco: string; schema: string }[]>`
        SELECT current_database() AS banco, current_schema() AS schema
    `;

    assert.equal(resultado[0]?.banco, ambiente.banco);
    assert.equal(resultado[0]?.schema, "public");

    const { criarApp } = await import("../../application/start/App.js");
    servidor = createServer(criarApp());
    servidor.listen(0, "127.0.0.1");
    await once(servidor, "listening");
    const endereco = servidor.address();
    assert.ok(endereco && typeof endereco !== "string");
    base = `http://127.0.0.1:${endereco.port}`;
});

after(async () => {
    try {
        if (servidor?.listening) {
            const atual = servidor;
            await new Promise<void>((resolve, reject) => {
                atual.close((erro) => erro ? reject(erro) : resolve());
                atual.closeAllConnections();
            });
        }
    } finally {
        await prisma.$disconnect();
    }
});

function requisitar(caminho: string, opcoes: RequestInit = {}) {
    const headers = new Headers(opcoes.headers);
    headers.set("Connection", "close");
    return fetch(`${base}${caminho}`, {
        ...opcoes,
        headers,
        signal: AbortSignal.timeout(8000)
    });
}

async function conferirErro(resposta: Response, status: number, codigo: string, mensagem: string) {
    assert.equal(resposta.status, status);
    assert.match(resposta.headers.get("content-type") ?? "", /^application\/json\b/);
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    assert.deepEqual(await resposta.json(), { status: "erro", erro: { codigo, mensagem } });
}

test("Aplicação real: saúde HTTP 200, sem x-powered-by", async () => {
    const resposta = await requisitar("/api/saude");
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    assert.equal(resposta.headers.has("x-powered-by"), false);
    assert.deepEqual(await resposta.json(), { status: "ok", aplicacao: "Seraphim" });
});

test("Aplicação real: prontidão HTTP 200 no banco de testes", async () => {
    const resposta = await requisitar("/api/prontidao");
    assert.equal(resposta.status, 200);
    assert.equal(resposta.headers.get("cache-control"), "no-store");
    assert.deepEqual(await resposta.json(), { status: "ok", aplicacao: "Seraphim", banco: "ok" });
});

test("Aplicação real: rota desconhecida da API devolve 404 JSON", async () => {
    await conferirErro(await requisitar("/api/inexistente"), 404, "ROTA_NAO_ENCONTRADA", "Rota da API não encontrada.");
});

test("Aplicação real: raiz sem frontend conserva o 404 do Express", async () => {
    const resposta = await requisitar("/");
    assert.equal(resposta.status, 404);
    assert.match(resposta.headers.get("content-type") ?? "", /^text\/html\b/);
    await resposta.text();
});

test("Aplicação real: JSON malformado devolve 400 antes do 404", async () => {
    const resposta = await requisitar("/api/inexistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"segredo":"nao-expor",'
    });
    await conferirErro(resposta, 400, "JSON_INVALIDO", "O corpo da requisição contém JSON inválido.");
});

test("Aplicação real: corpo acima de 100 KB devolve 413", async () => {
    const resposta = await requisitar("/api/inexistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dados: "a".repeat(110_000) })
    });
    await conferirErro(resposta, 413, "CORPO_MUITO_GRANDE", "O corpo da requisição excede o limite permitido.");
});

test("Aplicação real: codificação não suportada devolve 415", async () => {
    const resposta = await requisitar("/api/inexistente", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Encoding": "gzip" },
        body: "{}"
    });
    await conferirErro(resposta, 415, "CODIFICACAO_NAO_SUPORTADA", "A codificação da requisição não é suportada.");
});
