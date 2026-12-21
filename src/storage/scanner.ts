import type { AdbClient } from "../adb/client.js";

export interface LargeFile { bytes: number; path: string; protected: boolean }
export async function scanLargeFiles(adb: AdbClient, serial: string, minimumMiB = 100): Promise<LargeFile[]> {
  if (!Number.isInteger(minimumMiB) || minimumMiB < 1 || minimumMiB > 102400) throw new Error("--min-mib debe estar entre 1 y 102400");
  const output = await adb.shell(serial, ["find", "/sdcard", "-type", "f", "-size", `+${minimumMiB}M`, "-exec", "stat", "-c", "%s|%n", "{}", ";"]);
  return output.split(/\r?\n/).flatMap((line) => {
    const match = line.match(/^(\d+)\|(.+)$/);
    if (!match) return [];
    const filePath = match[2]!;
    return [{ bytes: Number(match[1]), path: filePath, protected: /\/(DCIM|Pictures|Documents|WhatsApp|Signal|Telegram)\//i.test(filePath) }];
  }).sort((a, b) => b.bytes - a.bytes);
}
