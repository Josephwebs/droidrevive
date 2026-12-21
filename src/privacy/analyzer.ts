import type { AdbClient } from "../adb/client.js";

export interface PrivacyFinding { packageName: string; grantedSensitivePermissions: string[] }
const sensitive = ["android.permission.CAMERA", "android.permission.RECORD_AUDIO", "android.permission.ACCESS_FINE_LOCATION", "android.permission.READ_CONTACTS", "android.permission.READ_SMS"];

export async function analyzePrivacy(adb: AdbClient, serial: string, packages: string[]): Promise<PrivacyFinding[]> {
  const findings: PrivacyFinding[] = [];
  for (const packageName of packages.slice(0, 50)) {
    const dump = await adb.shell(serial, ["dumpsys", "package", packageName]);
    const granted = sensitive.filter((permission) => new RegExp(`${permission.replaceAll(".", "\\.")}: granted=true`).test(dump));
    if (granted.length) findings.push({ packageName, grantedSensitivePermissions: granted });
  }
  return findings;
}
