import { describe, expect, it } from "vitest";
import { DroidReviveOrchestrator } from "../src/analysis/orchestrator.js";
import type { DeviceReport } from "../src/core/types.js";

const report: DeviceReport = { id: "x", capturedAt: "2026-01-01T00:00:00Z", source: "real", serial: "x", manufacturer: "XIAOMI", memory: {}, storage: { availableBytes: 2 * 1024 ** 3 }, battery: { temperatureC: 43 }, packages: ["com.android.systemui", "com.miui.analytics"], disabledPackages: [], thirdPartyPackages: [], settings: { window_animation_scale: "1", transition_animation_scale: "1", animator_duration_scale: "1" }, notes: [] };
describe("orquestador", () => {
  it("perfil conservador no incluye acciones", () => expect(new DroidReviveOrchestrator().analyze(report, "conservador").every((x) => !x.action)).toBe(true));
  it("perfil equilibrado solo propone animaciones", () => expect(new DroidReviveOrchestrator().analyze(report, "equilibrado").filter((x) => x.action).every((x) => x.action?.kind === "set_animation_scale")).toBe(true));
  it("perfil avanzado incluye bloatware permitido y nunca System UI", () => {
    const actions = new DroidReviveOrchestrator().analyze(report, "avanzado").flatMap((x) => x.action ? [x.action] : []);
    expect(actions).toContainEqual({ kind: "disable_package", packageName: "com.miui.analytics" });
    expect(JSON.stringify(actions)).not.toContain("systemui");
  });
  it("omite paquetes ya deshabilitados del plan", () => {
    const honorReport: DeviceReport = {
      ...report,
      manufacturer: "HONOR",
      packages: ["com.hihonor.android.totemweather"],
      disabledPackages: ["com.hihonor.android.totemweather"]
    };
    const actions = new DroidReviveOrchestrator().analyze(honorReport, "avanzado").flatMap((x) => x.action ? [x.action] : []);
    expect(actions).not.toContainEqual({ kind: "disable_package", packageName: "com.hihonor.android.totemweather" });
  });
  it("no propone deshabilitar paquetes si no pudo leer su estado", () => {
    const { disabledPackages: _disabledPackages, ...reportWithoutState } = report;
    const actions = new DroidReviveOrchestrator().analyze(reportWithoutState, "avanzado").flatMap((x) => x.action ? [x.action] : []);
    expect(actions.some((action) => action.kind === "disable_package")).toBe(false);
  });
});
