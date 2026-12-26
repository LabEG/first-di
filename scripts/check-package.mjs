import { join, resolve } from "node:path";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const npm = process.env.npm_execpath;
const cwd = mkdtempSync(join(tmpdir(), "first-di-consumer-"));
try {
    // Keep npm 10 from printing prepare output before the JSON even with --ignore-scripts.
    const pack = [npm, "pack", "--ignore-scripts", "--foreground-scripts=false", "--json", "--pack-destination", cwd];
    const [archive] = JSON.parse(execFileSync(process.execPath, pack, { encoding: "utf8" }));
    writeFileSync(join(cwd, "package.json"), JSON.stringify({ private: true, type: "module" }));
    const install = [npm, "install", "--ignore-scripts", "--no-audit", "--no-fund", `./${archive.filename}`];
    execFileSync(process.execPath, install, { cwd, stdio: "inherit" });
    writeFileSync(join(cwd, "consumer.mts"), `
        import { DI, resolve } from "first-di";
        class Service { value = 42; }
        const service: Service = resolve(Service);
        if (service.value !== 42 || service !== resolve(Service) || service === new DI().resolve(Service)) {
            throw new Error("Unexpected service resolution");
        }
    `);
    const compile = [resolve("node_modules/typescript/bin/tsc"), "--strict", "--module", "NodeNext", "--target", "ES2020", "consumer.mts"];
    execFileSync(process.execPath, compile, { cwd, stdio: "inherit" });
    execFileSync(process.execPath, ["consumer.mjs"], { cwd, stdio: "inherit" });
} finally {
    rmSync(cwd, { force: true, recursive: true });
}
