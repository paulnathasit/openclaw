import { describe, expect, it } from "vitest";
import { entryEscapesTarget } from "./skills-install.js";

describe("entryEscapesTarget", () => {
  const target = "/tmp/install-root";

  it("allows normal relative paths", () => {
    expect(entryEscapesTarget("bin/signal-cli", target)).toBe(false);
    expect(entryEscapesTarget("lib/signal.jar", target)).toBe(false);
    expect(entryEscapesTarget("README.md", target)).toBe(false);
  });

  it("allows nested directories", () => {
    expect(entryEscapesTarget("signal-cli-0.13/bin/signal-cli", target)).toBe(false);
    expect(entryEscapesTarget("a/b/c/d.txt", target)).toBe(false);
  });

  it("allows trailing slash (directory entry)", () => {
    expect(entryEscapesTarget("bin/", target)).toBe(false);
    expect(entryEscapesTarget("lib/ext/", target)).toBe(false);
  });

  it("rejects path traversal with ../", () => {
    expect(entryEscapesTarget("../etc/passwd", target)).toBe(true);
    expect(entryEscapesTarget("foo/../../etc/shadow", target)).toBe(true);
    expect(entryEscapesTarget("../../../tmp/evil", target)).toBe(true);
  });

  it("rejects absolute paths", () => {
    expect(entryEscapesTarget("/etc/passwd", target)).toBe(true);
    expect(entryEscapesTarget("/tmp/other/file", target)).toBe(true);
  });

  it("rejects backslash-separated traversal paths (normalized to /)", () => {
    // Backslashes are normalized to forward slashes before validation
    // because some zip tools use `\` as separator even on POSIX
    expect(entryEscapesTarget("..\\etc\\passwd", target)).toBe(true);
    expect(entryEscapesTarget("foo\\..\\..\\etc\\shadow", target)).toBe(true);
  });

  it("allows entry that resolves exactly to targetDir", () => {
    expect(entryEscapesTarget(".", target)).toBe(false);
    expect(entryEscapesTarget("./", target)).toBe(false);
  });
});
