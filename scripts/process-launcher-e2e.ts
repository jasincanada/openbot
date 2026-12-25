import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { electronPath } from "./desktop-probe";
const OUT = resolve(".openbot-build/process-launcher-e2e"); mkdirSync(OUT, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const built = spawnSync(process.execPath, ["build", "scripts/tmp-app2.ts", "--external=electron", "--target=node", "--format=cjs", `--outfile=${join(OUT, "app.cjs")}`], { encoding: "utf8" });
if (built.status !== 0) throw new Error(built.stderr);
const pipe = `\\\\.\\pipe\\openbot-probe-${process.pid}`;
const server = createServer((s) => s.on("error", () => undefined)); await new Promise<void>((r) => server.listen(pipe, () => r()));
async function one(variant: string, how: string, stall: boolean, stdin: boolean) {
  const name = `${variant}-${how}-${stall ? "stall" : "clean"}-${stdin ? "stdin" : "timer"}`;
  const dir = join(OUT, "data", `José 用户's [x] ${name}`); mkdirSync(dir, { recursive: true });
  const trace = join(OUT, `trace-${name}.txt`); writeFileSync(trace, "");
  const env = { ...process.env, WATCHDOG_TRACE: trace }; delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(electronPath(), [join(OUT, "app.cjs"), `--variant=${variant}`, `--how=${how}`, `--user-data=${dir}`, `--pipe=${pipe}`, ...(stall ? ["--stall=1"] : []), ...(stdin ? ["--stdin=1"] : [])], { env, stdio: [stdin ? "pipe" : "ignore", "ignore", "ignore"] });
  const ended = new Promise<{ code: number | null; at: number }>((r) => child.once("exit", (code) => r({ code, at: Date.now() })));
  for (let i = 0; i < 300 && !existsSync(join(dir, "ready")); i++) await sleep(100);
  if (stdin) child.stdin?.write("go\n");
  const result = await Promise.race([ended, sleep(17000).then(() => null)]);
  if (!result) child.kill("SIGKILL"); else await sleep(3000);
  const text = readFileSync(trace, "utf8"); const exitAt = Number(/exit event (\d+)/.exec(text)?.[1] ?? 0);
  const log = join(dir, "logs", "main", "main.log");
  return { name, endedMsAfterExitEvent: result && exitAt ? result.at - exitAt : null, code: result?.code ?? null, trace: text.trim().split(/\r?\n/), mainLog: existsSync(log) ? readFileSync(log, "utf8").trim() : null };
}
const cases: [string, string, boolean, boolean][] = [
  ["current", "quit", true, false], ["attached", "quit", true, false], ["nohide", "quit", true, false], ["cmd", "quit", true, false],
  ["none", "quit", false, false], ["none", "quit", false, true], ["none", "exit", false, true], ["attached", "quit", false, false],
];
const results: unknown[] = [];
for (let i = 0; i < cases.length; i += 4) { results.push(...(await Promise.all(cases.slice(i, i + 4).map((c) => one(...c))))); writeFileSync(join(OUT, "report.json"), JSON.stringify(results, null, 1)); }
server.close(); process.exit(0);
