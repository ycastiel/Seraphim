// A guarda também é executada quando o arquivo é chamado diretamente.
await import("./VerificarAmbiente.mjs");

const { prisma } = await import("@seraphim/database");
const { obterSenhaDemo, semearDemo } = await import("./DadosDemo.js");

try {
    const senha = obterSenhaDemo();

    await prisma.$transaction(async (tx) => {
        await semearDemo(tx, senha);
    });

    console.log("Seed demo concluída. Contas existentes preservadas.");
} catch {
    console.error("Falha ao executar seed demo. Confira a configuração e o status das migrations.");
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}

export {};
