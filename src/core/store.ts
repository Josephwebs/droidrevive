import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./paths.js";

export type StoreKind = "reports" | "benchmarks" | "snapshots";

function safeId(id: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(id) || id.includes("..")) throw new Error("Identificador de archivo inválido");
  return id;
}

export class JsonStore {
  constructor(private readonly root = dataDir) {}
  async save<T>(kind: StoreKind, id: string, value: T): Promise<string> {
    const dir = path.join(this.root, kind);
    await mkdir(dir, { recursive: true });
    const target = path.join(dir, `${safeId(id)}.json`);
    await writeFile(target, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    return target;
  }
  async read<T>(kind: StoreKind, id: string): Promise<T> {
    return JSON.parse(await readFile(path.join(this.root, kind, `${safeId(id)}.json`), "utf8")) as T;
  }
  async latest<T>(kind: StoreKind): Promise<T | undefined> {
    const dir = path.join(this.root, kind);
    try {
      const names = (await readdir(dir)).filter((x) => x.endsWith(".json")).sort().reverse();
      return names[0] ? this.read<T>(kind, names[0].slice(0, -5)) : undefined;
    } catch { return undefined; }
  }
}
