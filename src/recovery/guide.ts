import type { DeviceReport } from "../core/types.js";

export function recoveryGuide(report?: DeviceReport): string[] {
  const maker = report?.manufacturer?.toLowerCase() ?? "desconocido";
  const lines = [
    "DroidRevive no evita PIN, patrón, contraseña, FRP ni bloqueos antirrobo.",
    "Un teléfono bloqueado normalmente no permite una nueva autorización ADB.",
    "Primero intenta la recuperación de la cuenta Google asociada: https://accounts.google.com/signin/recovery",
    "Si debes restablecer, se borrarán los datos locales no respaldados y luego se exigirá la cuenta previamente vinculada (FRP)."
  ];
  if (maker.includes("samsung")) lines.push("Samsung: usa SmartThings Find o soporte oficial y verifica la cuenta Samsung asociada.");
  else if (maker.includes("xiaomi")) lines.push("Xiaomi: usa la recuperación oficial de la cuenta Xiaomi y el soporte del fabricante.");
  else if (maker.includes("motorola")) lines.push("Motorola: consulta el procedimiento oficial de restablecimiento para el modelo exacto.");
  else lines.push("Consulta el soporte oficial del fabricante para el modelo exacto.");
  lines.push("DroidRevive solo muestra la guía; no ejecuta el restablecimiento.");
  return lines;
}
