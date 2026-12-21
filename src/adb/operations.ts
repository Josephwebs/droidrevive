import type { SafeAction } from "../core/types.js";
import { debloatCatalog } from "../optimization/debloatCatalog.js";

const essentialPrefixes = ["com.android", "android", "com.google.android.gms", "com.google.android.gsf", "com.google.android.permissioncontroller", "com.google.android.modulemetadata"];
const allowedBloatware = new Set(debloatCatalog.map((entry) => entry.packageName));

export function isPackageActionAllowed(name: string): boolean {
  return allowedBloatware.has(name) && !essentialPrefixes.some((p) => name === p || name.startsWith(`${p}.`));
}

export function compileAction(action: SafeAction): readonly string[] {
  if (action.kind === "set_animation_scale") return ["settings", "put", "global", action.setting, action.value];
  if (!isPackageActionAllowed(action.packageName)) throw new Error(`Paquete fuera de la lista segura: ${action.packageName}`);
  return ["pm", "disable-user", "--user", "0", action.packageName];
}

export function compileRollback(action: SafeAction, before: string | null): readonly string[] {
  if (action.kind === "set_animation_scale") {
    return before === null ? ["settings", "delete", "global", action.setting] : ["settings", "put", "global", action.setting, before];
  }
  return ["pm", "enable", "--user", "0", action.packageName];
}

export async function readBefore(client: { shell(s: string, a: readonly string[]): Promise<string> }, serial: string, action: SafeAction): Promise<string | null> {
  if (action.kind === "set_animation_scale") {
    const value = await client.shell(serial, ["settings", "get", "global", action.setting]);
    return value === "null" || value === "" ? null : value;
  }
  const disabled = await client.shell(serial, ["pm", "list", "packages", "-d"]);
  return disabled.split(/\r?\n/).some((x) => x === `package:${action.packageName}`) ? "disabled" : "enabled";
}

export function expectedAppliedState(action: SafeAction): string {
  return action.kind === "set_animation_scale" ? action.value : "disabled";
}
