import { randomUUID } from "node:crypto";
import type { DeviceReport, Benchmark } from "../core/types.js";

export function benchmarkFromReport(report: DeviceReport): Benchmark {
  return { id: `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`, serial: report.serial, capturedAt: new Date().toISOString(), source: "real", memory: report.memory, storage: report.storage, battery: report.battery, ...(report.processCount !== undefined ? { processCount: report.processCount } : {}) };
}

export function compareBenchmarks(before: Benchmark, after: Benchmark): Record<string, number | null> {
  const delta = (a?: number, b?: number) => a === undefined || b === undefined ? null : b - a;
  return { availableMemoryKb: delta(before.memory.availableKb, after.memory.availableKb), availableStorageBytes: delta(before.storage.availableBytes, after.storage.availableBytes), processCount: delta(before.processCount, after.processCount), batteryTemperatureC: delta(before.battery.temperatureC, after.battery.temperatureC) };
}
