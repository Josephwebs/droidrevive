export type Risk = "bajo" | "medio" | "alto";
export type Profile = "conservador" | "equilibrado" | "avanzado";

export interface DeviceRef { serial: string; state: string; model?: string; product?: string }
export type AdbMdnsServiceType = "_adb._tcp" | "_adb-tls-connect._tcp" | "_adb-tls-pairing._tcp";
export interface AdbMdnsService { name: string; type: AdbMdnsServiceType; endpoint: string }
export interface MemoryInfo { totalKb?: number; availableKb?: number }
export interface StorageInfo { totalBytes?: number; usedBytes?: number; availableBytes?: number }
export interface BatteryInfo { level?: number; temperatureC?: number; health?: string; status?: string }
export interface DeviceReport {
  id: string;
  capturedAt: string;
  source: "real";
  serial: string;
  manufacturer?: string;
  model?: string;
  androidVersion?: string;
  sdk?: number;
  cpuAbi?: string;
  securityPatch?: string;
  memory: MemoryInfo;
  storage: StorageInfo;
  battery: BatteryInfo;
  packages: string[];
  disabledPackages?: string[];
  thirdPartyPackages: string[];
  settings: Record<string, string | null>;
  processCount?: number;
  notes: string[];
}

export type SafeAction =
  | { kind: "set_animation_scale"; setting: "window_animation_scale" | "transition_animation_scale" | "animator_duration_scale"; value: "0" | "0.5" | "1" }
  | { kind: "disable_package"; packageName: string };

export interface Recommendation {
  id: string;
  module: string;
  title: string;
  reason: string;
  evidence: string[];
  benefit: string;
  risk: Risk;
  reversible: boolean;
  perceivedOnly?: boolean;
  minProfile: Profile;
  action?: SafeAction;
}

export interface Snapshot {
  id: string;
  serial: string;
  createdAt: string;
  changes: Array<{ action: SafeAction; before: string | null; applied: boolean }>;
}

export interface Benchmark { id: string; serial: string; capturedAt: string; source: "real"; memory: MemoryInfo; storage: StorageInfo; battery: BatteryInfo; processCount?: number }
