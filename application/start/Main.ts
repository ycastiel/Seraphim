import { criarApp } from "./App.js";

const porta = Number(process.env.PORT ?? "3000");
const host = "127.0.0.1";

if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    throw new Error("PORT deve ser um número inteiro entre 1 e 65535.");
}

const app = criarApp();
const servidor = app.listen(porta, host, () => {
    console.log(`Seraphim disponível em http://${host}:${porta}`);
});

servidor.on("error", (erro: NodeJS.ErrnoException) => {
    console.error(`Falha ao iniciar o servidor HTTP (${erro.code ?? "ERRO"}).`);
    process.exitCode = 1;
});
