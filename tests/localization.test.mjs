import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ts from "typescript";
import { syncConfigurationContracts } from "../scripts/sdk/configuration/contracts.mjs";
import { test } from "node:test";
import { validateManifest } from "../scripts/validate.mjs";
import { packagePlugin, inspectArchive } from "../tools/plugin.mjs";
import { validateLocalization } from "../scripts/plugins/configuration/localization.mjs";

const schema = {
  version: 1,
  groups: [{ id: "general", title: "General" }],
  fields: [
    {
      id: "indentation",
      group: "general",
      title: "Indentation",
      default: "editor",
      schema: {
        type: "string",
        maxLength: 16,
        enum: ["editor", "spaces", "", "__proto__"],
      },
    },
    {
      id: "enabled",
      group: "general",
      title: "Enabled",
      default: false,
      schema: { type: "boolean" },
    },
  ],
};
const localization = () => ({
  version: 1,
  locales: {
    "zh-CN": {
      configuration: {
        groups: { general: { title: "通用" } },
        fields: {
          indentation: {
            title: "缩进",
            description: "缩进方式",
            enumLabels: { editor: "遵循编辑器" },
          },
        },
      },
    },
  },
});

test("localization validates metadata without changing canonical configuration data", () => {
  const original = structuredClone(schema);
  validateLocalization(localization(), schema);
  validateLocalization(undefined, schema);
  validateLocalization(null, schema);
  assert.deepEqual(schema, original);
  validateLocalization(
    { version: 1, locales: { ja: { configuration: {} } } },
    schema,
  );
});

test("localization rejects invalid locales references text and resource bounds", () => {
  const changes = [
    (value) => {
      value.version = 2;
    },
    (value) => {
      value.unknown = true;
    },
    (value) => {
      value.locales = [];
    },
    (value) => {
      value.locales = {};
    },
    (value) => {
      value.locales["zh-cn"] = value.locales["zh-CN"];
    },
    (value) => {
      value.locales["not_a_locale"] = value.locales["zh-CN"];
    },
    (value) => {
      value.locales["zh-CN"].configuration.groups.unknown = { title: "未知" };
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.missing = { title: "未知" };
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.enumLabels.other =
        "其他";
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.title = " ";
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.description =
        "a".repeat(513);
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.title =
        "unsafe\u202e";
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.enumLabels = null;
    },
    (value) => {
      value.locales["zh-CN"].configuration.groups = null;
    },
    (value) => {
      value.locales["zh-CN"].configuration.fields.indentation.script =
        "execute";
    },
  ];
  for (const change of changes) {
    const value = localization();
    change(value);
    assert.throws(
      () => validateLocalization(value, schema),
      JSON.stringify(value),
    );
  }
  assert.throws(() => validateLocalization(localization(), undefined));
  const oversized = localization();
  oversized.locales = Object.fromEntries(
    Array.from({ length: 33 }, (_, i) => [
      `aa-${String(i).padStart(3, "0")}`,
      oversized.locales["zh-CN"],
    ]),
  );
  assert.throws(() => validateLocalization(oversized, schema));
});

test("manifest packaging preserves localized metadata and rejects invalid references", async (t) => {
  const manifest = {
    id: "example",
    name: "Example",
    description: "Example plugin",
    author: "Example",
    version: "1.0.0",
    apiVersion: 1,
    main: "index.mjs",
    runtime: "node",
    readme: "README.md",
    permissions: [],
    commands: [],
    configuration: schema,
    localization: localization(),
  };
  validateManifest(manifest, "example");
  const root = await mkdtemp(join(tmpdir(), "tunnelde-localized-package-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries({
    "package.json": JSON.stringify({
      repository: "https://github.com/TunneldeDev/example",
    }),
    "tunnelde-plugin.json": JSON.stringify(manifest),
    "index.mjs": "export const value = 1;\n",
    "README.md":
      "Localized configuration plugin installation and permission documentation. ".repeat(
        3,
      ),
  }))
    await writeFile(join(root, name), content);
  await packagePlugin({ root });
  const archive = inspectArchive(
    await readFile(join(root, "artifacts/example-1.0.0.zip")),
  );
  const packaged = JSON.parse(
    archive.get("tunnelde-plugin.json").toString("utf8"),
  );
  assert.deepEqual(packaged.localization, manifest.localization);
  assert.deepEqual(packaged.configuration, schema);
  manifest.localization.locales["zh-CN"].configuration.fields.missing = {
    title: "Unknown",
  };
  await writeFile(join(root, "tunnelde-plugin.json"), JSON.stringify(manifest));
  assert.throws(() => validateManifest(manifest, "example"), /localized field/);
  await assert.rejects(packagePlugin({ root }), /localized field/);
});

test("localization type synchronization detects drift and preserves older host compatibility", async () => {
  const root = await mkdtemp(join(tmpdir(), "tunnelde-localization-contract-"));
  const app = join(root, "app");
  const sdk = join(root, "sdk");
  try {
    await mkdir(join(app, "src/lib/extensions/contracts/configuration"), {
      recursive: true,
    });
    for (const name of ["schema", "document", "migration"])
      await writeFile(
        join(app, "src/lib/extensions/contracts/configuration", name + ".ts"),
        "export interface Example {}\n",
      );
    await syncConfigurationContracts(app, sdk, false);
    await syncConfigurationContracts(app, sdk, true);
    await assert.rejects(
      readFile(join(sdk, "configuration/localization.d.mts")),
      /ENOENT/,
    );
    const source = "export interface PluginLocalization { version: 1 }\n";
    await writeFile(
      join(app, "src/lib/extensions/contracts/localization.ts"),
      source,
    );
    await syncConfigurationContracts(app, sdk, false);
    await syncConfigurationContracts(app, sdk, true);
    const path = join(sdk, "configuration/localization.d.mts");
    await writeFile(path, "stale\n");
    await assert.rejects(
      syncConfigurationContracts(app, sdk, true),
      /Localization contract differs/,
    );
    assert.equal(await readFile(path, "utf8"), "stale\n");
    await syncConfigurationContracts(app, sdk, false);
    assert.equal(await readFile(path, "utf8"), source);
    for (const dependency of [
      'import type { Locale } from "./localizationLocale.js";\n',
      'export type { Locale } from "./localizationLocale.js";\n',
      "export namespace Private {}\n",
    ]) {
      await writeFile(
        join(app, "src/lib/extensions/contracts/localization.ts"),
        dependency,
      );
      await assert.rejects(
        syncConfigurationContracts(app, sdk, false),
        /must be self-contained/,
      );
      assert.equal(await readFile(path, "utf8"), source);
    }
    await rm(join(app, "src/lib/extensions/contracts/localization.ts"));
    await syncConfigurationContracts(app, sdk, true);
    assert.equal(await readFile(path, "utf8"), source);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("localization locale syntax matches the host RFC 5646 cases and locale count boundaries", async () => {
  const cases = JSON.parse(
    await readFile(
      new URL("./fixtures/localization/locales.json", import.meta.url),
    ),
  );
  const pack = localization().locales["zh-CN"];
  for (const locale of cases.valid)
    validateLocalization({ version: 1, locales: { [locale]: pack } }, schema);
  for (const locale of cases.invalid)
    assert.throws(
      () =>
        validateLocalization(
          { version: 1, locales: { [locale]: pack } },
          schema,
        ),
      locale,
    );
  const bounded = {
    version: 1,
    locales: Object.fromEntries(
      Array.from({ length: 32 }, (_, i) => [
        `aa-${String(i).padStart(3, "0")}`,
        pack,
      ]),
    ),
  };
  validateLocalization(bounded, schema);
  bounded.locales["aa-032"] = pack;
  assert.throws(
    () => validateLocalization(bounded, schema),
    /declaration limits/,
  );
});

test("localization rejects unknown members including null at every metadata level", () => {
  const members = [
    (value) => value,
    (value) => value.locales["zh-CN"],
    (value) => value.locales["zh-CN"].configuration,
    (value) => value.locales["zh-CN"].configuration.groups.general,
    (value) => value.locales["zh-CN"].configuration.fields.indentation,
  ];
  for (const member of members) {
    for (const unknown of [true, null]) {
      const value = localization();
      member(value).unknown = unknown;
      assert.throws(() => validateLocalization(value, schema));
    }
  }
  for (const invalid of [null, [], "map", 1]) {
    for (const key of ["groups", "fields"]) {
      const value = localization();
      value.locales["zh-CN"].configuration[key] = invalid;
      assert.throws(() => validateLocalization(value, schema));
    }
    const value = localization();
    value.locales["zh-CN"].configuration.fields.indentation.enumLabels =
      invalid;
    assert.throws(() => validateLocalization(value, schema));
  }
  for (const invalid of [null, [], 1, "label"]) {
    const value = localization();
    value.locales["zh-CN"].configuration.fields.indentation = invalid;
    assert.throws(() => validateLocalization(value, schema));
    value.locales["zh-CN"].configuration.groups.general = invalid;
    assert.throws(() => validateLocalization(value, schema));
  }
});

test("localization accepts partial and null optional labels and validates literal enum references", () => {
  for (const configuration of [
    {},
    { groups: {}, fields: {} },
    { fields: { indentation: {} } },
    { fields: { indentation: { title: null, description: null } } },
    { fields: { indentation: { description: "Description" } } },
    { fields: { indentation: { enumLabels: {} } } },
    {
      fields: {
        indentation: {
          enumLabels: JSON.parse('{"":"Empty","__proto__":"Literal"}'),
        },
      },
    },
  ])
    validateLocalization(
      { version: 1, locales: { en: { configuration } } },
      schema,
    );
  const value = localization();
  value.locales["zh-CN"].configuration.fields.enabled = {
    enumLabels: { true: "On" },
  };
  assert.throws(() => validateLocalization(value, schema), /enum choice/);
  const nonEnum = structuredClone(schema);
  delete nonEnum.fields[0].schema.enum;
  assert.throws(
    () => validateLocalization(localization(), nonEnum),
    /enum choice/,
  );
});

test("localization bounds Unicode titles descriptions and enum labels and rejects unsafe text", () => {
  const destinations = [
    [(pack) => pack.configuration.groups.general, "title", 120],
    [(pack) => pack.configuration.fields.indentation, "title", 120],
    [(pack) => pack.configuration.fields.indentation, "description", 512],
    [(pack) => pack.configuration.fields.indentation.enumLabels, "editor", 120],
  ];
  for (const [destination, key, maximum] of destinations) {
    for (const character of ["中", "😀"]) {
      const value = localization();
      destination(value.locales["zh-CN"])[key] = character.repeat(maximum);
      validateLocalization(value, schema);
      destination(value.locales["zh-CN"])[key] += character;
      assert.throws(() => validateLocalization(value, schema));
    }
    for (const text of [
      "",
      " ",
      "\ufeff",
      "x\0",
      "x\n",
      "x\u007f",
      "x\u0085",
      "x\u009f",
      "x\u202a",
      "x\u202e",
      "x\u2066",
      "x\u2069",
      "x\ud800",
      "x\udfff",
    ]) {
      const value = localization();
      destination(value.locales["zh-CN"])[key] = text;
      assert.throws(() => validateLocalization(value, schema));
    }
  }
});

test("localization enforces the exact host serialized UTF-8 budget without mutating metadata", () => {
  const declaration = structuredClone(schema);
  declaration.fields = Array.from({ length: 16 }, (_, i) => ({
    ...schema.fields[0],
    id: `field${i}`,
  }));
  const value = {
    version: 1,
    locales: Object.fromEntries(
      Array.from({ length: 32 }, (_, i) => [
        `aa-${String(i).padStart(3, "0")}`,
        {
          configuration: {
            fields: Object.fromEntries(
              declaration.fields.map((field) => [
                field.id,
                { description: "a" },
              ]),
            ),
          },
        },
      ]),
    ),
  };
  const limit = 256 * 1024;
  let remaining = limit - Buffer.byteLength(JSON.stringify(value));
  let adjustable;
  for (const pack of Object.values(value.locales)) {
    for (const field of Object.values(pack.configuration.fields)) {
      const extra = Math.min(511, remaining);
      field.description += "a".repeat(extra);
      remaining -= extra;
      if (!remaining) {
        adjustable = field;
        break;
      }
    }
    if (!remaining) break;
  }
  assert.equal(remaining, 0);
  assert.ok(adjustable.description.length < 512);
  assert.equal(Buffer.byteLength(JSON.stringify(value)), limit);
  validateLocalization(value, declaration);
  const before = structuredClone(value);
  adjustable.description += "a";
  assert.equal(Buffer.byteLength(JSON.stringify(value)), limit + 1);
  assert.throws(
    () => validateLocalization(value, declaration),
    /declaration limits/,
  );
  adjustable.description = adjustable.description.slice(0, -1);
  adjustable.description = "中" + adjustable.description.slice(1);
  assert.equal(Buffer.byteLength(JSON.stringify(value)), limit + 2);
  assert.throws(
    () => validateLocalization(value, declaration),
    /declaration limits/,
  );
  adjustable.description = "a" + adjustable.description.slice(1);
  for (const pack of Object.values(value.locales)) {
    pack.configuration.groups = {};
    for (const field of Object.values(pack.configuration.fields)) {
      field.title = null;
      field.enumLabels = {};
    }
  }
  assert.ok(Buffer.byteLength(JSON.stringify(value)) > limit);
  const withOptionalMembers = structuredClone(value);
  validateLocalization(value, declaration);
  assert.deepEqual(value, withOptionalMembers);
  for (const [locale, pack] of Object.entries(before.locales)) {
    for (const [id, field] of Object.entries(pack.configuration.fields))
      assert.equal(
        value.locales[locale].configuration.fields[id].description,
        field.description,
      );
  }
});

test("public localization package types accept partial metadata and reject invalid members", () => {
  const program = ts.createProgram(
    [resolve("tests/fixtures/localization/consumer.mts")],
    {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      types: ["node"],
    },
  );
  assert.deepEqual(
    ts
      .getPreEmitDiagnostics(program)
      .map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      ),
    [],
  );
});
