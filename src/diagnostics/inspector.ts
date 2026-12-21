import { randomUUID } from "node:crypto";
import type { AdbClient } from "../adb/client.js";
import type { DeviceReport } from "../core/types.js";
import { parseBattery, parseDf, parseMeminfo, parsePackages } from "./parsers.js";

async function optional(run: () => Promise<string>, notes: string[], label: string): Promise<string> {
  try { return await run(); } catch { notes.push(`${label}: no disponible`); return ""; }
}

async function optionalPackages(run: () => Promise<string>, notes: string[], label: string): Promise<string[] | undefined> {
  try { return parsePackages(await run()); } catch { notes.push(`${label}: no disponible`); return undefined; }
}

export async function inspectDevice(adb: AdbClient, serial: string): Promise<DeviceReport> {
  const notes: string[] = [];
  const sh = (args: readonly string[], label: string) => optional(() => adb.shell(serial, args), notes, label);
  const props = ["ro.product.manufacturer", "ro.product.model", "ro.build.version.release", "ro.build.version.sdk", "ro.product.cpu.abi", "ro.build.version.security_patch"] as const;
  const [propValues, mem, df, battery, packages, disabledPackages, thirdParty, processes, ...settings] = await Promise.all([
    Promise.all(props.map((p) => sh(["getprop", p], p))),
    sh(["cat", "/proc/meminfo"], "memoria"), sh(["df", "-k", "/data"], "almacenamiento"),
    sh(["dumpsys", "battery"], "batería"), sh(["pm", "list", "packages"], "paquetes"),
    optionalPackages(() => adb.shell(serial, ["pm", "list", "packages", "-d"]), notes, "paquetes deshabilitados"),
    sh(["pm", "list", "packages", "-3"], "paquetes de usuario"), sh(["ps", "-A"], "procesos"),
    ...(["window_animation_scale", "transition_animation_scale", "animator_duration_scale"] as const).map((key) => sh(["settings", "get", "global", key], key))
  ]);
  const value = (i: number) => propValues[i] || undefined;
  const manufacturer = value(0), model = value(1), androidVersion = value(2), sdk = Number(value(3)), cpuAbi = value(4), securityPatch = value(5);
  const settingNames = ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"];
  return {
    id: `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`,
    capturedAt: new Date().toISOString(), source: "real", serial,
    ...(manufacturer ? { manufacturer } : {}), ...(model ? { model } : {}),
    ...(androidVersion ? { androidVersion } : {}), ...(Number.isFinite(sdk) ? { sdk } : {}),
    ...(cpuAbi ? { cpuAbi } : {}), ...(securityPatch ? { securityPatch } : {}),
    memory: parseMeminfo(mem), storage: parseDf(df), battery: parseBattery(battery),
    packages: parsePackages(packages), ...(disabledPackages ? { disabledPackages } : {}), thirdPartyPackages: parsePackages(thirdParty),
    settings: Object.fromEntries(settingNames.map((k, i) => [k, settings[i] === "null" || !settings[i] ? null : settings[i]!])),
    ...(processes ? { processCount: Math.max(0, processes.split(/\r?\n/).filter(Boolean).length - 1) } : {}), notes
  };
}
