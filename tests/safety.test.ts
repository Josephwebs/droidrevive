import { describe, expect, it } from "vitest";
import { compileAction, compileRollback } from "../src/adb/operations.js";
import { SafeExecutor } from "../src/safety/executor.js";
import { createPlanId } from "../src/safety/plan.js";
import type { AdbClient } from "../src/adb/client.js";
import type { JsonStore } from "../src/core/store.js";
import type { Recommendation, Snapshot } from "../src/core/types.js";

describe("catálogo seguro", () => {
  it("compila animación tipada", () => expect(compileAction({ kind: "set_animation_scale", setting: "animator_duration_scale", value: "0.5" })).toEqual(["settings", "put", "global", "animator_duration_scale", "0.5"]));
  it("permite eliminar animaciones como sacrificio reversible", () => expect(compileAction({ kind: "set_animation_scale", setting: "window_animation_scale", value: "0" })).toEqual(["settings", "put", "global", "window_animation_scale", "0"]));
  it("rechaza paquetes arbitrarios", () => expect(() => compileAction({ kind: "disable_package", packageName: "com.android.systemui" })).toThrow(/lista segura/));
  it("restaura valor previo", () => expect(compileRollback({ kind: "set_animation_scale", setting: "window_animation_scale", value: "0.5" }, "1")).toEqual(["settings", "put", "global", "window_animation_scale", "1"]));
  it("liga el identificador al dispositivo y a las acciones exactas", () => {
    const item = (value: "0" | "0.5"): Recommendation => ({ id: value, module: "test", title: "test", reason: "test", evidence: [], benefit: "test", risk: "bajo", reversible: true, minProfile: "avanzado", action: { kind: "set_animation_scale", setting: "window_animation_scale", value } });
    expect(createPlanId("telefono-a", [item("0.5")])).toHaveLength(64);
    expect(createPlanId("telefono-a", [item("0.5")])).not.toBe(createPlanId("telefono-b", [item("0.5")]));
    expect(createPlanId("telefono-a", [item("0.5")])).not.toBe(createPlanId("telefono-a", [item("0")]));
  });
  it("detiene rollback si el estado cambió después de aplicar", async () => {
    const calls: readonly string[][] = [];
    const adb = { shell: async (_serial: string, args: readonly string[]) => { (calls as string[][]).push([...args]); return "1"; } } as unknown as AdbClient;
    const store = { save: async () => undefined } as unknown as JsonStore;
    const snapshot: Snapshot = { id: "snap", serial: "phone", createdAt: "2026-01-01T00:00:00Z", changes: [{ action: { kind: "set_animation_scale", setting: "window_animation_scale", value: "0.5" }, before: "1", applied: true }] };
    await expect(new SafeExecutor(adb, store).rollback(snapshot)).rejects.toThrow(/cambió después/);
    expect(calls).toEqual([["settings", "get", "global", "window_animation_scale"]]);
  });
});
