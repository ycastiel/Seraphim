import { PrismaPg } from "@prisma/adapter-pg";
import { obterUrlBanco } from "../../config/Index.js";
import { PrismaClient } from "../generated/client.js";

const adapter = new PrismaPg({
    connectionString: obterUrlBanco(),
    connectionTimeoutMillis: 3000
});

export const prisma = new PrismaClient({ adapter });

// Tipo da transação interativa inferido da instância pública.
export type Transacao = Parameters<
    Parameters<typeof prisma.$transaction>[0]
>[0];
