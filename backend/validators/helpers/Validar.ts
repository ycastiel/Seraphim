import type { z } from "zod";
import { ErroValidacao, type OrigemEntrada } from "../../config/Erros.js";

// Usar o retorno validado, nunca a entrada original da requisição.
// Para refinamentos assíncronos, criar uma variante somente quando necessária.
export function validarEntrada<T extends z.ZodType>(
    schema: T,
    entrada: unknown,
    origem: OrigemEntrada
): z.output<T> {
    const resultado = schema.safeParse(entrada);

    if (!resultado.success) {
        throw new ErroValidacao(origem);
    }

    return resultado.data;
}
