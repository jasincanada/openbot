import { app } from "electron";
import { appendFileSync, openSync, read, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { stopStuckExitAfterLimit as current } from "./tmp-v-current";
import { stopStuckExitAfterLimit as attached } from "./tmp-v-attached";
import { stopStuckExitAfterLimit as nohide } from "./tmp-v-nohide";
import { stopStuckExitAfterLimit as cmd } from "./tmp-v-cmd";
const arg = (n: string) => process.argv.find((v) => v.startsWith(`--${n}=`))?.slice(n.length + 3) ?? "";
const userData = arg("user-data"); app.setPath("userData", userData);
const start = ({ current, attached, nohide, cmd } as Record<string, (d: string) => void>)[arg("variant")];
start?.(join(userData, "logs"));
process.on("exit", () => { appendFileSync(process.env.WATCHDOG_TRACE ?? "", `exit event ${Date.now()}\n`); });
void app.whenReady().then(() => {
  const go = () => {
    if (arg("stall")) for (let i = 0; i < 4; i++) read(openSync(arg("pipe"), "r"), Buffer.alloc(1), 0, 1, null, () => undefined);
    const how = arg("how"); if (how === "quit") app.quit(); else if (how === "exit") app.exit(0); else process.exit(0);
  };
  writeFileSync(join(userData, "ready"), String(Date.now()));
  if (arg("stdin")) createInterface({ input: process.stdin }).on("line", go); else setTimeout(go, 1500);
});
