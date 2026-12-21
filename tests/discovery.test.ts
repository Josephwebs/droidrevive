import { describe, expect, it } from "vitest";
import { parseMdnsServices } from "../src/adb/client.js";

describe("descubrimiento mDNS", () => {
  it("lee servicios de conexión y emparejamiento", () => expect(parseMdnsServices(`List of discovered mdns services\nadb-A1B2-C3D4._adb-tls-connect._tcp. _adb-tls-connect._tcp 192.168.1.42:37123\nadb-XY._adb-tls-pairing._tcp. _adb-tls-pairing._tcp 192.168.1.42:40217`)).toEqual([
    { name: "adb-A1B2-C3D4._adb-tls-connect._tcp.", type: "_adb-tls-connect._tcp", endpoint: "192.168.1.42:37123" },
    { name: "adb-XY._adb-tls-pairing._tcp.", type: "_adb-tls-pairing._tcp", endpoint: "192.168.1.42:40217" }
  ]));
  it("ignora anuncios ajenos", () => expect(parseMdnsServices("printer _ipp._tcp 192.168.1.8:631")).toEqual([]));
  it("acepta IPv6 entre corchetes", () => expect(parseMdnsServices("phone _adb-tls-connect._tcp [fe80::1]:5555")[0]?.endpoint).toBe("[fe80::1]:5555"));
});
