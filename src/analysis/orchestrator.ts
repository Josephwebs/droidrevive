import type { DeviceReport, Profile, Recommendation } from "../core/types.js";
import { isPackageActionAllowed } from "../adb/operations.js";
import { compatibleDebloatEntries } from "../optimization/debloatCatalog.js";

const rank: Record<Profile, number> = { conservador: 0, equilibrado: 1, avanzado: 2 };

export class DroidReviveOrchestrator {
  analyze(report: DeviceReport, profile: Profile = "equilibrado"): Recommendation[] {
    const out: Recommendation[] = [];
    const scales = ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"] as const;
    for (const setting of scales) {
      const current = report.settings[setting];
      if (current !== "0.5") out.push({
        id: `developer.${setting}`, module: "Opciones de desarrollador", title: `Reducir ${setting} a 0.5x`,
        reason: "Acorta las animaciones sin desactivarlas.", evidence: [`Valor actual: ${current ?? "no definido"}`],
        benefit: "Mayor velocidad percibida; no aumenta CPU ni RAM.", risk: "bajo", reversible: true, perceivedOnly: true,
        minProfile: "equilibrado", action: { kind: "set_animation_scale", setting, value: "0.5" }
      });
    }
    const disabledPackages = report.disabledPackages;
    const known = disabledPackages === undefined ? [] : compatibleDebloatEntries(report.manufacturer)
      .filter((entry) => report.packages.includes(entry.packageName) && !disabledPackages.includes(entry.packageName) && isPackageActionAllowed(entry.packageName));
    for (const entry of known) out.push({
      id: `bloatware.${entry.packageName}`, module: "Aplicaciones opcionales", title: `Deshabilitar ${entry.title}`,
      reason: `Módulo opcional instalado. Sacrificio: ${entry.sacrifice}`, evidence: [`Paquete instalado: ${entry.packageName}`],
      benefit: "Puede reducir procesos y actividad en segundo plano si la función estaba activa.", risk: entry.risk, reversible: true, minProfile: "avanzado",
      action: { kind: "disable_package", packageName: entry.packageName }
    });
    if ((report.storage.availableBytes ?? Infinity) < 5 * 1024 ** 3) out.push({
      id: "storage.low", module: "Almacenamiento", title: "Revisar almacenamiento disponible",
      reason: "El espacio libre es inferior a 5 GiB.", evidence: [`Libre: ${formatBytes(report.storage.availableBytes)}`],
      benefit: "Liberar espacio puede evitar fallos y degradación por almacenamiento lleno.", risk: "bajo", reversible: false, minProfile: "conservador"
    });
    if ((report.battery.temperatureC ?? 0) >= 42) out.push({
      id: "performance.temperature", module: "Rendimiento", title: "Investigar temperatura elevada",
      reason: "La batería reporta 42 °C o más.", evidence: [`Temperatura: ${report.battery.temperatureC} °C`],
      benefit: "Detectar carga, señal o aplicación causante antes de modificar el sistema.", risk: "bajo", reversible: true, minProfile: "conservador"
    });
    return out.filter((x) => rank[x.minProfile] <= rank[profile]);
  }
}

export function formatBytes(value?: number): string {
  if (value === undefined) return "no disponible";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let n = value, i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}
