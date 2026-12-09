import { describe, expect, it } from "vitest";
import { cn } from "./cn";
import { isDefined, isNonEmptyString } from "./guards";

describe("guards", () => {
  it("isDefined drops null and undefined but keeps falsy values", () => {
    expect([0, null, "", undefined, false, 3].filter(isDefined)).toEqual([0, "", false, 3]);
  });

  it("isNonEmptyString keeps only non-blank strings", () => {
    expect(["a", "", "  ", null, undefined, false, "b"].filter(isNonEmptyString)).toEqual(["a", "b"]);
  });

  it("cn joins truthy class names", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
});
