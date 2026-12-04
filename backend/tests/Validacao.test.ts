import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import { z } from "zod";
import { ErroValidacao, rotaNaoEncontrada, tratarErro } from "../config/Erros.js";
import { validarEntrada } from "../validators/helpers/Validar.js";

// Schemas exclusivamente demonstrativos; não são regras do Seraphim.
const schema = z.strictObject({ nome: z.string().trim().min(1) });

test("Validação retorna dados normalizados sem modificar a entrada", () => {
    const entrada = { nome: "  Exemplo  " };
    const dados = validarEntrada(schema, entrada, "corpo");
    assert.deepEqual(dados, { nome: "Exemplo" });
    assert.equal(entrada.nome, "  Exemplo  ");
});

test("Campos ausentes, tipos incorretos e propriedades extras são rejeitados", () => {
    for (const entrada of [{}, { nome: 123 }, { nome: " " }, { nome: "Exemplo", extra: true }]) {
        assert.throws(() => validarEntrada(schema, entrada, "corpo"), ErroValidacao);
    }
});

test("Validação de consulta e parâmetros identifica a origem da falha", () => {
    const consulta = z.strictObject({ limite: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100)) });
    const parametros = z.strictObject({ id: z.uuid() });
    assert.equal(validarEntrada(consulta, { limite: "20" }, "consulta").limite, 20);
    assert.throws(
        () => validarEntrada(consulta, { limite: ["20", "30"] }, "consulta"),
        (erro) => erro instanceof ErroValidacao && erro.origem === "consulta"
    );
    assert.throws(
        () => validarEntrada(parametros, { id: "invalido" }, "parametros"),
        (erro) => erro instanceof ErroValidacao && erro.origem === "parametros"
    );
});

test("Middleware HTTP devolve 400 sanitizado e mantém erros internos como 500", async () => {
    const app = express();
    app.use(express.json());
    app.post("/validacao", (req, res) => {
        const dados = validarEntrada(schema, req.body, "corpo");
        res.json(dados);
    });
    app.get("/falha-interna", () => {
        z.number().parse("falha interna simulada");
    });
    app.use(rotaNaoEncontrada);
    app.use(tratarErro);

    const servidor = app.listen(0, "127.0.0.1");
    try {
        await once(servidor, "listening");
        const endereco = servidor.address();
        assert.ok(endereco && typeof endereco !== "string");
        const base = `http://127.0.0.1:${endereco.port}`;

        const enviar = (body: unknown) => fetch(`${base}/validacao`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Connection: "close" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(5000)
        });

        const valida = await enviar({ nome: "  Exemplo  " });
        assert.equal(valida.status, 200);
        assert.deepEqual(await valida.json(), { nome: "Exemplo" });

        const invalida = await enviar({ nome: 123, segredo: "nao-expor" });
        assert.equal(invalida.status, 400);
        assert.equal(invalida.headers.get("cache-control"), "no-store");
        assert.deepEqual(await invalida.json(), {
            status: "erro",
            erro: {
                codigo: "ENTRADA_INVALIDA",
                mensagem: "Os dados da requisição são inválidos.",
                origem: "corpo"
            }
        });

        const interna = await fetch(`${base}/falha-interna`, {
            headers: { Connection: "close" },
            signal: AbortSignal.timeout(5000)
        });
        assert.equal(interna.status, 500);
        assert.deepEqual(await interna.json(), {
            status: "erro",
            erro: {
                codigo: "ERRO_INTERNO",
                mensagem: "Ocorreu um erro interno na aplicação."
            }
        });
    } finally {
        if (servidor.listening) {
            await new Promise<void>((resolve, reject) => {
                servidor.close((erro) => {
                    if (erro) {
                        reject(erro);
                        return;
                    }
                    resolve();
                });
                servidor.closeAllConnections();
            });
        }
    }
});
