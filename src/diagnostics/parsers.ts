import type { BatteryInfo, MemoryInfo, StorageInfo } from "../core/types.js";

export function parseMeminfo(text: string): MemoryInfo {
  const get = (key: string) => Number(text.match(new RegExp(`^${key}:\\s+(\\d+)`, "m"))?.[1]) || undefined;
  const totalKb = get("MemTotal"), availableKb = get("MemAvailable");
  return { ...(totalKb !== undefined ? { totalKb } : {}), ...(availableKb !== undefined ? { availableKb } : {}) };
}

export function parseDf(text: string): StorageInfo {
  const rows = text.split(/\r?\n/).filter((x) => /^\/\S+\s+\d+\s+\d+\s+\d+\s+\S+\s+\S+/.test(x.trim()));
  const row = rows.find((x) => /\s\/data\s*$/.test(x)) ?? rows[0];
  if (!row) return {};
  const parts = row.trim().split(/\s+/);
  const [total, used, available] = parts.slice(1, 4).map(Number);
  return {
    ...(Number.isFinite(total) ? { totalBytes: total! * 1024 } : {}),
    ...(Number.isFinite(used) ? { usedBytes: used! * 1024 } : {}),
    ...(Number.isFinite(available) ? { availableBytes: available! * 1024 } : {})
  };
}

export function parseBattery(text: string): BatteryInfo {
  const field = (name: string) => text.match(new RegExp(`^\\s*${name}:\\s*(.+)$`, "mi"))?.[1]?.trim();
  const level = Number(field("level"));
  const rawTemp = Number(field("temperature"));
  const health = field("health"), status = field("status");
  return { ...(Number.isFinite(level) ? { level } : {}), ...(Number.isFinite(rawTemp) ? { temperatureC: rawTemp / 10 } : {}), ...(health ? { health } : {}), ...(status ? { status } : {}) };
}

export function parsePackages(text: string): string[] {
  return text.split(/\r?\n/).map((x) => x.replace(/^package:/, "").trim()).filter(Boolean).sort();
}
