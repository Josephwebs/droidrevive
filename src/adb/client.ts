import { spawn } from "node:child_process";
import { z } from "zod";
import type { AdbMdnsService, AdbMdnsServiceType, DeviceRef } from "../core/types.js";

const endpointSchema = z.string().regex(/^(?:\[[0-9a-fA-F:]+\]|[a-zA-Z0-9.-]+):(?:[1-9]\d{0,4})$/, "usa HOST:PUERTO");
const pairCodeSchema = z.string().regex(/^\d{6}$/, "el código debe tener 6 dígitos");
const mdnsTypes = new Set<AdbMdnsServiceType>(["_adb._tcp", "_adb-tls-connect._tcp", "_adb-tls-pairing._tcp"]);

export function parseMdnsServices(text: string): AdbMdnsService[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const match = line.trim().match(/^(\S+)\s+(\S+)\s+((?:\[[0-9a-fA-F:]+\]|[a-zA-Z0-9.-]+):[1-9]\d{0,4})$/);
    if (!match || !mdnsTypes.has(match[2] as AdbMdnsServiceType)) return [];
    return [{ name: match[1]!, type: match[2] as AdbMdnsServiceType, endpoint: match[3]! }];
  });
}

export class AdbError extends Error {
  constructor(message: string, readonly args: readonly string[], readonly stderr = "") { super(message); }
}

export class AdbClient {
  constructor(readonly binary = process.env.ADB_PATH || "adb", readonly timeoutMs = 20_000) {}
  async run(args: readonly string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.binary, [...args], { stdio: ["ignore", "pipe", "pipe"], shell: false });
      let stdout = "", stderr = "";
      const timer = setTimeout(() => { child.kill("SIGTERM"); reject(new AdbError("ADB agotó el tiempo de espera", args, stderr)); }, this.timeoutMs);
      child.stdout.on("data", (x: Buffer) => { stdout += x.toString(); });
      child.stderr.on("data", (x: Buffer) => { stderr += x.toString(); });
      child.on("error", (error) => { clearTimeout(timer); reject(new AdbError(`No se pudo ejecutar ADB: ${error.message}`, args)); });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code === 0) resolve(stdout.trim());
        else reject(new AdbError(stderr.trim() || `ADB terminó con código ${code}`, args, stderr));
      });
    });
  }
  version(): Promise<string> { return this.run(["version"]); }
  async mdnsAvailable(): Promise<boolean> {
    try { return /mdns daemon version|mdns discovery enabled/i.test(await this.run(["mdns", "check"])); }
    catch { return false; }
  }
  async discover(): Promise<AdbMdnsService[]> { return parseMdnsServices(await this.run(["mdns", "services"])); }
  async devices(): Promise<DeviceRef[]> {
    const lines = (await this.run(["devices", "-l"])).split(/\r?\n/).slice(1).filter(Boolean);
    return lines.map((line) => {
      const [serial = "", state = "unknown", ...attrs] = line.trim().split(/\s+/);
      const map = Object.fromEntries(attrs.filter((x) => x.includes(":" )).map((x) => { const i = x.indexOf(":"); return [x.slice(0, i), x.slice(i + 1)]; }));
      return { serial, state, ...(map.model ? { model: map.model } : {}), ...(map.product ? { product: map.product } : {}) };
    });
  }
  async pair(endpoint: string, code: string): Promise<string> {
    return this.run(["pair", endpointSchema.parse(endpoint), pairCodeSchema.parse(code)]);
  }
  async connect(endpoint: string): Promise<string> { return this.run(["connect", endpointSchema.parse(endpoint)]); }
  shell(serial: string, args: readonly string[]): Promise<string> {
    if (!serial || args.length === 0) throw new AdbError("Comando ADB incompleto", args);
    return this.run(["-s", serial, "shell", ...args]);
  }
  async requireDevice(serial?: string): Promise<DeviceRef> {
    const ready = (await this.devices()).filter((d) => d.state === "device");
    if (serial) {
      const found = ready.find((d) => d.serial === serial);
      if (!found) throw new AdbError(`Dispositivo no disponible: ${serial}`, []);
      return found;
    }
    if (ready.length === 0) throw new AdbError("No hay Android autorizado. Usa 'droidrevive connect'.", []);
    if (ready.length > 1) throw new AdbError("Hay varios Android. Usa --serial.", []);
    return ready[0]!;
  }
}
