import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

test("profile mutation facades, root exports and UI/RPC DTOs retain frozen profile languages when experimental preferences expand", () => {
  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    strict: true, noEmit: true, skipLibCheck: false, types: ["node"],
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  const expandedFiles = new Set();
  host.readFile = path => {
    const source = readFile(path);
    if (!path.endsWith("/preferences/groups/general.d.mts") && !path.endsWith("/preferences/data/groups/general.d.mts")) return source;
    assert.match(source, /readonly "language":/);
    expandedFiles.add(path);
    return source.replace(/(readonly "language":)[^;]+;/, '$1 "system" | "zh-CN" | "en-US" | "de-DE" | "ja-JP";');
  };
  const program = ts.createProgram([resolve("tests/fixtures/profiles-mutations/consumer.mts")], options, host);
  assert.equal(expandedFiles.size, 2);
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")), []);
});
