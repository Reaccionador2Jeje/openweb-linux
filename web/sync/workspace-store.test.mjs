import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWorkspacePath } from "./workspace-store.js";

test("normalizes safe relative workspace paths", () => {
  assert.equal(normalizeWorkspacePath("projects/demo/README.md"), "projects/demo/README.md");
});

test("rejects traversal and absolute paths", () => {
  for (const path of ["../secret", "a/../../secret", "/etc/passwd", "C:/Windows/system.ini", "a//b", "a/./b"]) {
    assert.throws(() => normalizeWorkspacePath(path));
  }
});

test("rejects hidden credential directories and secret files", () => {
  for (const path of [
    ".ssh/id_ed25519", "project/.gnupg/key", "project/.env",
    "project/private.pem", "id_rsa", "project/.aws/credentials",
    "project/.azure/profile", "project/.kube/config",
    "project/.docker/config.json", "project/.git/config"
  ]) {
    assert.throws(() => normalizeWorkspacePath(path));
  }
});
