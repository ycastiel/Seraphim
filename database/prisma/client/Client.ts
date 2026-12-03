import { PrismaPg } from "@prisma/adapter-pg";
import { obterUrlBanco } from "../../config/Index.js";
import { PrismaClient } from "../generated/client.js";

const adapter = new PrismaPg({
    connectionString: obterUrlBanco()
});

export const prisma = new PrismaClient({ adapter });
