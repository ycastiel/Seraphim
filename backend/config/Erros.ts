import type { ErrorRequestHandler, RequestHandler } from "express";

export type OrigemEntrada = "corpo" | "consulta" | "parametros";

export class ErroValidacao extends Error {
    constructor(public readonly origem: OrigemEntrada) {
        super("Os dados da requisição são inválidos.");
        this.name = "ErroValidacao";
    }
}

export const rotaNaoEncontrada: RequestHandler = (_req, res) => {
    res.set("Cache-Control", "no-store");

    res.status(404).json({
        status: "erro",
        erro: {
            codigo: "ROTA_NAO_ENCONTRADA",
            mensagem: "Rota da API não encontrada."
        }
    });
};

export const tratarErro: ErrorRequestHandler = (erro: unknown, _req, res, next) => {
    if (res.headersSent) {
        next(erro);
        return;
    }

    res.set("Cache-Control", "no-store");

    if (erro instanceof ErroValidacao) {
        res.status(400).json({
            status: "erro",
            erro: {
                codigo: "ENTRADA_INVALIDA",
                mensagem: erro.message,
                origem: erro.origem
            }
        });
        return;
    }

    let status = 500;
    let codigo = "ERRO_INTERNO";
    let mensagem = "Ocorreu um erro interno na aplicação.";

    if (typeof erro === "object" && erro !== null) {
        const tipo = "type" in erro ? erro.type : undefined;
        const statusErro = "status" in erro ? erro.status : undefined;

        if (tipo === "entity.parse.failed") {
            status = 400;
            codigo = "JSON_INVALIDO";
            mensagem = "O corpo da requisição contém JSON inválido.";
        } else if (tipo === "entity.too.large") {
            status = 413;
            codigo = "CORPO_MUITO_GRANDE";
            mensagem = "O corpo da requisição excede o limite permitido.";
        } else if (
            tipo === "encoding.unsupported" ||
            tipo === "charset.unsupported"
        ) {
            status = 415;
            codigo = "CODIFICACAO_NAO_SUPORTADA";
            mensagem = "A codificação da requisição não é suportada.";
        } else if (
            typeof statusErro === "number" &&
            Number.isInteger(statusErro) &&
            statusErro >= 400 &&
            statusErro < 500
        ) {
            status = statusErro;
            codigo = "REQUISICAO_INVALIDA";
            mensagem = "Não foi possível processar a requisição.";
        }
    }

    if (status === 500) {
        console.error("Falha interna ao processar uma requisição da API.");
    }

    res.status(status).json({
        status: "erro",
        erro: {
            codigo,
            mensagem
        }
    });
};
