export type DestinoDemo = "desenvolvimento" | "teste";

export interface AmbienteDemo {
    url: string;
    banco: string;
}

export function obterAmbiente(destino: DestinoDemo): AmbienteDemo;
export function verificarAmbiente(destino: DestinoDemo): Promise<AmbienteDemo>;
