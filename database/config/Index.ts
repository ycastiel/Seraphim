export function obterUrlBanco(): string {
    const url = process.env.DATABASE_URL;

    if (!url?.trim()) {
        throw new Error("DATABASE_URL não configurada.");
    }

    return url;
}

export function obterAmbiente(destino: "desenvolvimento" | "teste") {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Operações demo e de teste proibidas em produção.");
    }

    const teste = destino === "teste";
    const variavel = teste ? "DATABASE_URL_TEST" : "DATABASE_URL";
    const esperado = teste ? "seraphim_test" : "seraphim";
    const valor = process.env[variavel];

    if (!valor?.trim()) {
        throw new Error(`${variavel} não configurada. Nenhum banco alternativo será utilizado.`);
    }

    let url: URL;
    let banco: string;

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
