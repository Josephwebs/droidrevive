import { randomUUID } from "node:crypto";
import type { AdbClient } from "../adb/client.js";
import { compileAction, compileRollback, expectedAppliedState, readBefore } from "../adb/operations.js";
import type { Recommendation, Snapshot } from "../core/types.js";
import type { JsonStore } from "../core/store.js";

export class SafeExecutor {
  constructor(private adb: AdbClient, private store: JsonStore) {}
  async apply(serial: string, recommendations: Recommendation[]): Promise<Snapshot> {
    const actions = recommendations.flatMap((r) => r.action ? [r.action] : []);
    const snapshot: Snapshot = { id: `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`, serial, createdAt: new Date().toISOString(), changes: [] };
    for (const action of actions) snapshot.changes.push({ action, before: await readBefore(this.adb, serial, action), applied: false });
    await this.store.save("snapshots", snapshot.id, snapshot);
    for (const change of snapshot.changes) {
      if (change.before === expectedAppliedState(change.action)) continue;
      await this.adb.shell(serial, compileAction(change.action));
      change.applied = true;
      await this.store.save("snapshots", snapshot.id, snapshot);
      const after = await readBefore(this.adb, serial, change.action);
      if (after !== expectedAppliedState(change.action)) throw new Error(`Verificación fallida después de aplicar ${change.action.kind}`);
    }
    return snapshot;
  }
  async rollback(snapshot: Snapshot): Promise<void> {
    const changes = [...snapshot.changes].reverse().filter((change) => change.applied);
    for (const change of changes) {
      const current = await readBefore(this.adb, snapshot.serial, change.action);
      if (current !== expectedAppliedState(change.action)) {
        throw new Error(`Reversión detenida: ${change.action.kind} cambió después de la instantánea`);
      }
    }
    for (const change of changes) {
      await this.adb.shell(snapshot.serial, compileRollback(change.action, change.before));
      const restored = await readBefore(this.adb, snapshot.serial, change.action);
      if (restored !== change.before) throw new Error(`Verificación fallida al revertir ${change.action.kind}`);
      change.applied = false;
      await this.store.save("snapshots", snapshot.id, snapshot);
    }
  }
}
