import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const diretorio = fileURLToPath(new URL("../", import.meta.url));
const dist = new URL("../dist/", import.meta.url);
const configuracao = fileURLToPath(new URL("../config/tsconfig.application.json", import.meta.url));

// Limpar apenas o artefato reconstruível da application, nunca a database ou o storage.
rmSync(dist, { recursive: true, force: true });

const resultado = spawnSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", configuracao], {
    cwd: diretorio,
    stdio: "inherit"
});

if (resultado.error) {
    console.error("Não foi possível iniciar o compilador TypeScript.");
    process.exitCode = 1;
} else if (resultado.status !== 0) {
    process.exitCode = resultado.status ?? 1;
} else {
    console.log("Build HTTP concluído: application/dist/application/start/Main.js");
}
