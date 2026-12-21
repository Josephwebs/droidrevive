import { describe, expect, it } from "vitest";
import { JsonStore } from "../src/core/store.js";

describe("almacenamiento local", () => {
  it("rechaza rutas y traversal en identificadores", async () => {
    const store = new JsonStore("/tmp/droidrevive-test-store");
    await expect(store.read("snapshots", "../../secreto")).rejects.toThrow(/inválido/);
    await expect(store.read("snapshots", "carpeta/archivo")).rejects.toThrow(/inválido/);
  });
});
