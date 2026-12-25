import { app, session } from "electron";
import { appendFileSync, openSync, read } from "node:fs";
import { stopStuckExitAfterLimit as before } from "./tmp-watchdog-before";
import { stopStuckExitAfterLimit as after } from "../src/main/exit-watchdog";
import { join } from "node:path";
const arg = (n: string) => process.argv.find((v) => v.startsWith(`--${n}=`))?.slice(n.length + 3) ?? "";
const role = arg("role"), events = arg("events"), userData = arg("user-data"), pipe = arg("pipe"), arm = arg("arm");
const log = (what: string, data: unknown = null) => appendFileSync(events, `${JSON.stringify({ t: Date.now(), role, pid: process.pid, what, data })}\n`);
app.setPath("userData", userData);
const lock = app.requestSingleInstanceLock();
log("lock", lock);
if (!lock) process.exit(0);
(arm === "before" ? before : after)(join(userData, "logs"));
process.on("exit", () => log("exit event"));
app.on("quit", () => log("quit event"));
const stall = () => { for (let i = 0; i < 4; i++) read(openSync(pipe, "r"), Buffer.alloc(1), 0, 1, null, () => undefined); };
const URL_ = "https://example.test";
void app.whenReady().then(async () => {
  const cookies = session.fromPartition("persist:openbot-browser", { cache: true }).cookies;
  const names = async () => (await cookies.get({ url: URL_ })).map((c) => c.name).sort();
  const save = async (name: string) => {
    try { await cookies.set({ url: URL_, name, value: "yes", expirationDate: Date.now() / 1000 + 86400 }); await cookies.flushStore(); log("saved", name); }
    catch (e) { log("save failed", String(e)); }
  };
  log("cookies at start", await names());
  if (role === "read") return app.quit();
  await save(`signin_${role}`);
  const wait = Number(arg("stay") || 0);
  await new Promise((r) => setTimeout(r, wait || 1000));
  if (wait) await save(`late_${role}`);
  log("cookies before quit", await names());
  if (role === "stuck") {
    stall();
    if (arg("relaunch")) app.relaunch({ args: process.argv.slice(1).map((v) => v === "--role=stuck" ? "--role=relaunched" : v).filter((v) => !v.startsWith("--relaunch")).concat("--stay=25000") });
  }
  app.quit();
});
