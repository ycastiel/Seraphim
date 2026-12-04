import { createServer } from "node:http";

async function iniciar(): Promise<void> {
    const porta = Number(process.env.PORT ?? "3000");
    const host = "127.0.0.1";
    const urlBanco = process.env.DATABASE_URL;

    if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
        console.error("PORT deve ser um número inteiro entre 1 e 65535.");
        process.exitCode = 1;
        return;
    }

    if (!urlBanco?.trim() || !URL.canParse(urlBanco)) {
        console.error("DATABASE_URL ausente ou inválida.");
        process.exitCode = 1;
        return;
    }

    const url = new URL(urlBanco);

    if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname || url.pathname.length <= 1) {
        console.error("DATABASE_URL deve identificar um banco PostgreSQL.");
        process.exitCode = 1;
        return;
    }

    // Carregar o Client somente após validar o ambiente.
    const { prisma } = await import("@seraphim/database");
    const { criarApp } = await import("./App.js");
    const servidor = createServer(criarApp());
    let encerrando = false;

    async function encerrar(motivo: string, codigo = 0): Promise<void> {
        if (encerrando) {
            return;
        }

        encerrando = true;
        process.exitCode = codigo;
        console.log(`Encerrando Seraphim (${motivo})...`);

        const limite = setTimeout(() => {
            console.error("Limite de 10 segundos para encerramento excedido.");
            servidor.closeAllConnections();
            process.exit(1);
        }, 10_000);

        try {
            console.log("Encerrando servidor HTTP...");
        
            if (servidor.listening) {
                await new Promise<void>((resolve, reject) => {
                    servidor.close((erro) => {
                        if (erro) {
                            reject(erro);
                            return;
                        }
        
                        resolve();
                    });
                });
            }
        
            console.log("Servidor HTTP encerrado.");
        } catch {
            process.exitCode = 1;
            console.error("Falha ao encerrar o servidor HTTP.");
        }
        
        try {
            console.log("Desconectando Prisma...");
            await prisma.$disconnect();
            console.log("Conexão com PostgreSQL encerrada.");
        } catch {
            process.exitCode = 1;
            console.error("Falha ao encerrar o Prisma.");
        } finally {
            clearTimeout(limite);
        }
        
        console.log("Seraphim encerrado.");
    }

    process.on("SIGINT", () => void encerrar("SIGINT"));
    process.on("SIGTERM", () => void encerrar("SIGTERM"));

    servidor.on("error", (erro: NodeJS.ErrnoException) => {
        console.error(`Falha no servidor HTTP (${erro.code ?? "ERRO"}).`);
        void encerrar("erro HTTP", 1);
    });

    // O HTTP pode iniciar mesmo que o banco esteja temporariamente indisponível.
    servidor.listen(porta, host, () => {
        console.log(`Seraphim disponível em http://${host}:${porta}`);
    });
}

iniciar().catch(() => {
    console.error("Falha na inicialização do Seraphim. Verifique o ambiente e o build da database.");
    process.exitCode = 1;
});
