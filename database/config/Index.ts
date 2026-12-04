export function obterUrlBanco(): string {
    const url = process.env.DATABASE_URL;

    if (!url?.trim()) {
        throw new Error("DATABASE_URL não configurada.");
    }

    return url;
}
