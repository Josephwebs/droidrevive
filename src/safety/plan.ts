import { createHash } from "node:crypto";
import type { Recommendation } from "../core/types.js";

export function createPlanId(serial: string, recommendations: Recommendation[]): string {
  const actions = recommendations.flatMap((item) => item.action ? [item.action] : []);
  return createHash("sha256").update(JSON.stringify({ version: 1, serial, actions })).digest("hex");
}
