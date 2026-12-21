import type { AdbClient } from "../adb/client.js";

export interface UnusedApp { packageName: string; standbyBucket: number }

export function parseUnusedApps(text: string, installedThirdParty: readonly string[]): UnusedApp[] {
  const installed = new Set(installedThirdParty);
  const found = new Map<string, UnusedApp>();
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/package=(\S+)\s+u=0\s+bucket=(\d+).*\sidle=([yn])/);
    if (!match || match[3] !== "y" || Number(match[2]) < 50 || !installed.has(match[1]!)) continue;
    found.set(match[1]!, { packageName: match[1]!, standbyBucket: Number(match[2]) });
  }
  return [...found.values()].sort((a, b) => a.packageName.localeCompare(b.packageName));
}

export async function findUnusedApps(adb: AdbClient, serial: string, installedThirdParty: readonly string[]): Promise<UnusedApp[]> {
  return parseUnusedApps(await adb.shell(serial, ["dumpsys", "usagestats"]), installedThirdParty);
}
