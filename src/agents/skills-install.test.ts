import { describe, expect, it } from "vitest";
import { entryEscapesTarget, parseTarSymlinkTarget } from "./skills-install.js";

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
    expect(entryEscapesTarget("..\\etc\\passwd", target)).toBe(true);
    expect(entryEscapesTarget("foo\\..\\..\\etc\\shadow", target)).toBe(true);
  });

  it("allows entry that resolves exactly to targetDir", () => {
    expect(entryEscapesTarget(".", target)).toBe(false);
    expect(entryEscapesTarget("./", target)).toBe(false);
  });
});

describe("parseTarSymlinkTarget", () => {
  it("returns undefined for regular files", () => {
    expect(
      parseTarSymlinkTarget("-rw-r--r--  0 user group  1234 2026-01-01 00:00 file.txt"),
    ).toBeUndefined();
  });

  it("returns undefined for directories", () => {
    expect(
      parseTarSymlinkTarget("drwxr-xr-x  0 user group     0 2026-01-01 00:00 dir/"),
    ).toBeUndefined();
  });

  it("extracts symlink target from tar tvf line", () => {
    expect(
      parseTarSymlinkTarget("lrwxr-xr-x  0 user group     0 2026-01-01 00:00 ./evil-link -> /etc"),
    ).toBe("/etc");
  });

  it("extracts relative symlink targets", () => {
    expect(
      parseTarSymlinkTarget(
        "lrwxr-xr-x  0 user group     0 2026-01-01 00:00 ./link -> ../../../etc",
      ),
    ).toBe("../../../etc");
  });

  it("handles symlink to local path (safe)", () => {
    expect(
      parseTarSymlinkTarget(
        "lrwxr-xr-x  0 user group     0 2026-01-01 00:00 ./bin/cli -> ./lib/main",
      ),
    ).toBe("./lib/main");
  });
});
