import { describe, expect, it } from "vitest";
import { parseBattery, parseDf, parseMeminfo, parsePackages } from "../src/diagnostics/parsers.js";

describe("parsers de diagnóstico", () => {
  it("lee memoria", () => expect(parseMeminfo("MemTotal: 8000000 kB\nMemAvailable: 2500000 kB")).toEqual({ totalKb: 8000000, availableKb: 2500000 }));
  it("lee /data", () => expect(parseDf("Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/x 1000 400 600 40% /data")).toEqual({ totalBytes: 1024000, usedBytes: 409600, availableBytes: 614400 }));
  it("acepta el montaje aislado de shell de HONOR", () => expect(parseDf("Filesystem 1K-blocks Used Available Use% Mounted on\n/dev/block/dm-26 1000 400 600 40% /storage/emulated/0/Android/obb")).toEqual({ totalBytes: 1024000, usedBytes: 409600, availableBytes: 614400 }));
  it("lee batería", () => expect(parseBattery(" level: 87\n temperature: 315\n health: 2")).toMatchObject({ level: 87, temperatureC: 31.5, health: "2" }));
  it("normaliza paquetes", () => expect(parsePackages("package:z\npackage:a\n")).toEqual(["a", "z"]));
});
