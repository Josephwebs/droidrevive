import { formatBytes } from "../analysis/orchestrator.js";
import type { DeviceReport, Recommendation } from "../core/types.js";

export function renderReport(report: DeviceReport, recommendations: Recommendation[]): string {
  const lines = [
    "# Informe DroidRevive", "", `- Fuente: ${report.source} (ADB)`, `- Fecha: ${report.capturedAt}`,
    `- Dispositivo: ${report.manufacturer ?? "?"} ${report.model ?? "?"}`, `- Android: ${report.androidVersion ?? "?"} (SDK ${report.sdk ?? "?"})`,
    `- RAM disponible: ${report.memory.availableKb ? formatBytes(report.memory.availableKb * 1024) : "no disponible"}`,
    `- Almacenamiento libre: ${formatBytes(report.storage.availableBytes)}`, `- Batería: ${report.battery.level ?? "?"}% / ${report.battery.temperatureC ?? "?"} °C`, "", "## Recomendaciones", ""
  ];
  if (!recommendations.length) lines.push("No se generaron recomendaciones aplicables.");
  for (const item of recommendations) lines.push(`### ${item.title}`, "", `- Módulo: ${item.module}`, `- Riesgo: ${item.risk}`, `- Reversible: ${item.reversible ? "sí" : "no"}`, `- Motivo: ${item.reason}`, `- Beneficio: ${item.benefit}`, "");
  lines.push("## Límites", "", "No se atribuyen porcentajes de mejora. Este informe refleja solo datos disponibles durante la captura.", "");
  return lines.join("\n");
}
