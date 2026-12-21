import { describe, expect, it } from "vitest";
import { parseUnusedApps } from "../src/diagnostics/appUsage.js";

describe("uso de aplicaciones", () => {
  it("solo devuelve apps de usuario inactivas en bucket 50", () => {
    const text = "package=com.old u=0 bucket=50 reason=d used=<uninitialized> idle=y\npackage=com.active u=0 bucket=10 reason=d idle=n\npackage=com.system u=0 bucket=50 reason=d idle=y";
    expect(parseUnusedApps(text, ["com.old", "com.active"])).toEqual([{ packageName: "com.old", standbyBucket: 50 }]);
  });
});
