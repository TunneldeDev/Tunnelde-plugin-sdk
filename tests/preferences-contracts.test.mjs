import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { syncPreferencesContracts } from "../scripts/sdk/settings/preferences.mjs";

test("preference synchronization checks both independent DTOs and schemas without writing in check mode", async () => {
  const root = await mkdtemp(join(tmpdir(), "tunnelde-preferences-contract-"));
  const write = async (path, value) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, value); };
  const app = join(root, "app"), sdk = join(root, "sdk");
  try {
    await write(join(app, "src/lib/extensions/contracts/preferences/data/index.ts"), 'export type * from "./values.js";\n');
    await write(join(app, "src/lib/extensions/contracts/preferences/data/values.ts"), 'export interface PreferenceValues { readonly theme: "dark" | "light"; }\n');
    await write(join(app, "src-tauri/src/services/settings/preferences/mapping/mod.rs"), 'Group { id: "appearance" }');
    await write(join(app, "src-tauri/src/services/settings/preferences/schema/appearance.json"), '{"type":"object"}');
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    const dto = join(sdk, "rpc/settings/preferences/values.d.mts");
    const initial = await readFile(dto, "utf8");
    await write(dto, "outdated");
    await assert.rejects(syncPreferencesContracts(app, sdk, true), /Preference contract differs/);
    assert.equal(await readFile(dto, "utf8"), "outdated");
    await write(dto, initial);
    const schema = join(sdk, "preferences/schema.json");
    await write(schema, "{}");
    await assert.rejects(syncPreferencesContracts(app, sdk, true), /Preference schemas differ/);
    assert.equal(await readFile(schema, "utf8"), "{}");
    await write(join(app, "src/lib/extensions/contracts/preferences/data/values.ts"), 'import type { Settings } from "@/private";');
    await assert.rejects(syncPreferencesContracts(app, sdk, false), /Private preference/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("generated preference contracts keep historical SDK paths and reject colliding host names", async () => {
  const root = await mkdtemp(join(tmpdir(), "tunnelde-generated-preferences-"));
  const app = join(root, "app"), sdk = join(root, "sdk");
  const data = join(app, "src/lib/extensions/contracts/preferences/data");
  const write = async (path, value) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, value); };
  try {
    await write(join(data, "index.gen.ts"), 'export type * from "./groups/general.gen.js";\n');
    const declaration = 'export interface PreferenceGeneral { enabled: boolean }\n';
    await write(join(data, "groups/general.gen.ts"), declaration);
    await write(join(app, "src-tauri/src/services/settings/preferences/mapping/mod.rs"), 'Group { id: "general" }');
    await write(join(app, "src-tauri/src/services/settings/preferences/schema/general.json"), '{"type":"object"}');
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    assert.equal(await readFile(join(sdk, "rpc/settings/preferences/index.d.mts"), "utf8"), 'export type * from "./groups/general.mjs";\n');
    const path = join(sdk, "rpc/settings/preferences/groups/general.d.mts");
    assert.equal(await readFile(path, "utf8"), declaration);
    await assert.rejects(readFile(join(sdk, "rpc/settings/preferences/index.gen.d.mts")), /ENOENT/);
    await write(join(data, "groups/general.ts"), declaration);
    await assert.rejects(syncPreferencesContracts(app, sdk, false), /SDK paths collide/);
    assert.equal(await readFile(path, "utf8"), declaration);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("preference language schemas resolve the application registry and preserve enum-only hosts", async () => {
  const root = await mkdtemp(join(tmpdir(), "tunnelde-preference-languages-"));
  const app = join(root, "app"), sdk = join(root, "sdk");
  const write = async (path, value) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, value); };
  const sourcePath = join(app, "src-tauri/src/services/settings/preferences/schema/general.json");
  const registryPath = join(app, "src/i18n/locales.json");
  const outputPath = join(sdk, "preferences/schema.json");
  const runtimePath = join(sdk, "preferences/schema.mjs");
  const schema = {
    type: "object",
    properties: {
      language: { type: "string", enum: ["system", "zh-CN", "en-US"] },
      closeToTray: { type: "boolean" },
    },
  };
  try {
    await write(join(app, "src/lib/extensions/contracts/preferences/data/index.ts"), "export interface Example {}\n");
    await write(join(app, "src-tauri/src/services/settings/preferences/mapping/mod.rs"), 'Group { id: "general" }');
    await write(sourcePath, JSON.stringify(schema));
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    assert.deepEqual(JSON.parse(await readFile(outputPath, "utf8")).groups.general, schema);
    await assert.rejects(readFile(registryPath), /ENOENT/);

    schema.properties.language = { $ref: "tunnelde:application-language" };
    const source = JSON.stringify(schema);
    await write(sourcePath, source);
    await assert.rejects(syncPreferencesContracts(app, sdk, false), /ENOENT/);
    const registry = {
      "zh-CN": { name: "简体中文", language: "zh" },
      "en-US": { name: "English", language: "en" },
      "de-DE": { name: "Deutsch", language: "de" },
    };
    await write(registryPath, JSON.stringify(registry));
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    const generated = JSON.parse(await readFile(outputPath, "utf8"));
    assert.deepEqual(generated.groups.general, {
      ...schema,
      properties: {
        ...schema.properties,
        language: { type: "string", enum: ["system", "de-DE", "en-US", "zh-CN"] },
      },
    });
    assert.deepEqual((await import(pathToFileURL(runtimePath).href)).default, generated);
    assert.equal(await readFile(sourcePath, "utf8"), source);
    const initialJson = await readFile(outputPath, "utf8");
    const initialRuntime = await readFile(runtimePath, "utf8");
    registry["ja-JP"] = { name: "日本語", language: "ja" };
    await write(registryPath, JSON.stringify(registry));
    await assert.rejects(syncPreferencesContracts(app, sdk, true), /Preference schemas differ/);
    assert.equal(await readFile(outputPath, "utf8"), initialJson);
    assert.equal(await readFile(runtimePath, "utf8"), initialRuntime);
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    assert.deepEqual(JSON.parse(await readFile(outputPath, "utf8")).groups.general.properties.language.enum,
      ["system", "de-DE", "en-US", "ja-JP", "zh-CN"]);
    await rm(registryPath);
    schema.properties.language = { $ref: "other:language" };
    await write(sourcePath, JSON.stringify(schema));
    await syncPreferencesContracts(app, sdk, false);
    await syncPreferencesContracts(app, sdk, true);
    assert.deepEqual(JSON.parse(await readFile(outputPath, "utf8")).groups.general, schema);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("preference SDK types infer field replacements and reject private fields, invalid enums and incomplete nested values", () => {
  const program = ts.createProgram([resolve("tests/fixtures/preferences/consumer.mts")], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext, strict: true,
    noEmit: true, skipLibCheck: false, types: ["node"],
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(item => ts.flattenDiagnosticMessageText(item.messageText, "\n")), []);
});
