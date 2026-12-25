import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { electronPath } from "./desktop-probe";
const OUT = resolve(".openbot-build/process-launcher-e2e"); mkdirSync(OUT, { recursive: true });
const report: Record<string, unknown> = {};
const flush = () => writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 1));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ps = (script: string, env = {}) => { const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { env: { ...process.env, ...env }, encoding: "utf8" }); return (r.stdout + r.stderr).trim(); };
report.windows = ps("(Get-CimInstance Win32_OperatingSystem).Caption + ' ' + $PSVersionTable.PSVersion");
const e2eRun = new Promise<void>((done) => { const c = spawn(process.execPath, ["scripts/exit-watchdog-e2e.ts"], { stdio: "inherit" }); c.once("exit", (code) => { report.e2eStatus = code; const p = ".openbot-build/exit-watchdog-e2e/report.json"; report.e2e = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; flush(); done(); }); });
const zone = ps("(Get-TimeZone).Id");
ps("Set-TimeZone -Id 'Eastern Standard Time'");
report.clockChange = ps(`
$start = [DateTime]::FromFileTime(([DateTime]::Parse('2026-11-01T05:55:00Z').ToUniversalTime()).ToFileTimeUtc())
$reused = [DateTime]::FromFileTime(([DateTime]::Parse('2026-11-01T06:05:00Z').ToUniversalTime()).ToFileTimeUtc())
$exitA = '2026-11-01T06:05:00.000Z'; $exitB = '2026-11-01T05:55:00.000Z'
"own process taken as later: local=$($start -gt (Get-Date $exitA)) utc=$($start.ToUniversalTime() -gt (Get-Date $exitA).ToUniversalTime())"
"reused PID taken as later: local=$($reused -gt (Get-Date $exitB)) utc=$($reused.ToUniversalTime() -gt (Get-Date $exitB).ToUniversalTime())"`);
ps(`Set-TimeZone -Id '${zone}'`); flush();
const built = spawnSync(process.execPath, ["build", "scripts/tmp-watchdog-app.ts", "--external=electron", "--target=node", "--format=cjs", `--outfile=${join(OUT, "app.cjs")}`], { encoding: "utf8" });
if (built.status !== 0) { report.build = built.stderr; flush(); process.exit(1); }
const servers: ReturnType<typeof createServer>[] = [];
async function newPipe(name: string) { const pipe = `\\\\.\\pipe\\openbot-probe-${process.pid}-${name}`; const server = createServer((s) => s.on("error", () => undefined)); servers.push(server); await new Promise<void>((r) => server.listen(pipe, () => r())); return pipe; }
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const children = (pid: number) => ps(`Get-CimInstance Win32_Process -Filter "ParentProcessId=${pid}" | ForEach-Object { $_.Name + ' ' + $_.ProcessId + ' ' + ([regex]::Match($_.CommandLine,'(--type=\\S+|--utility-sub-type=\\S+).*?').Value) }`).split(/\r?\n/).filter(Boolean);
function scene(name: string, arm: string, pipe: string) {
  const dir = join(OUT, "data", `José 用户's [x] ${name}`); mkdirSync(dir, { recursive: true });
  const events = join(OUT, `events-${name}.jsonl`); writeFileSync(events, "");
  const read = () => readFileSync(events, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
  const start = (role: string, extra: string[] = []) => spawn(electronPath(), [join(OUT, "app.cjs"), `--role=${role}`, `--arm=${arm}`, `--events=${events}`, `--user-data=${dir}`, `--pipe=${pipe}`, ...extra], { env, stdio: "ignore" });
  const until = async (role: string, what: string, ms = 40000) => { const end = Date.now() + ms; for (;;) { const hit = read().find((e) => e.role === role && e.what === what); if (hit || Date.now() > end) return hit ?? null; await sleep(100); } };
  const gone = async (pid: number, ms: number) => { const from = Date.now(); while (Date.now() - from < ms) { if (!alive(pid)) return Date.now(); await sleep(50); } return null; };
  const mainLog = () => { const p = join(dir, "logs", "main", "main.log"); return existsSync(p) ? readFileSync(p, "utf8") : ""; };
  const line = (start_: ReturnType<typeof read>) => start_.map((e) => ({ role: e.role, what: e.what, data: e.data }));
  return { start, until, gone, mainLog, read, line };
}
async function run(name: string, arm: string, mode: "late" | "early" | "relaunch" | "clean") {
  const s = scene(name, arm, await newPipe(name)); const out: Record<string, unknown> = { arm, mode };
  try {
    if (mode === "clean") { s.start("next"); const q = await s.until("next", "quit event"); const end = await s.gone(q.pid, 10000); out.endedMs = end ? end - q.t : null; await sleep(1000); out.helpersLeft = ps(`@(Get-CimInstance Win32_Process -Filter "ParentProcessId=${q.pid}").Count`); out.mainLog = s.mainLog(); (report.scenes as Record<string, unknown>)[name] = out; flush(); return; }
    s.start("stuck", mode === "relaunch" ? ["--relaunch=1"] : []);
    const quit = await s.until("stuck", "quit event"); const pid = quit.pid as number;
    out.childrenWhileStuck = children(pid); out.stuckAfterQuit = alive(pid);
    const networkPid = Number(/ (\d+) .*network/i.exec((out.childrenWhileStuck as string[]).join("\n"))?.[1] ?? 0) || null;
    if (mode === "early") s.start("next", ["--stay=20000"]);
    const end = await s.gone(pid, 20000); out.stoppedAfterMs = end ? end - quit.t : null; out.aliveAfter20s = alive(pid);
    if (mode === "late") {
      await sleep(1500);
      s.start("next"); await s.until("next", "quit event"); await sleep(2500);
    } else if (mode === "early") { await s.until("next", "quit event", 60000); await sleep(2500); }
    else { const r = await s.until("relaunched", "lock"); out.relaunchedAliveAfterStop = r ? alive(r.pid) : null; const q = await s.until("relaunched", "quit event", 60000); out.relaunchedLivedMs = q && r ? q.t - r.t : null; await sleep(2500); }
    s.start("read"); const seen = await s.until("read", "cookies at start"); out.savedOnDisk = seen?.data ?? null;
    out.mainLog = s.mainLog().trim(); out.networkPid = networkPid;
    if (alive(pid)) process.kill(pid, "SIGKILL");
    out.events = s.read().map((e) => `${e.role} ${e.what} ${JSON.stringify(e.data)}`);
  } catch (e) { out.failure = String(e); out.events = s.line(s.read()); }
  (report.scenes ??= {} as Record<string, unknown>); (report.scenes as Record<string, unknown>)[name] = out; flush();
}
report.scenes = {};
await Promise.all([e2eRun, run("before-late", "before", "late"), run("after-late", "after", "late"), run("after-early", "after", "early"), run("after-relaunch", "after", "relaunch"), run("after-clean", "after", "clean")]);
flush(); process.exit(0);
