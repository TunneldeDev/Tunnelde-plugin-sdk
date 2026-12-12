import assert from "node:assert/strict";
import { object } from "./schema.mjs";
import { isPluginLocalizationLocale } from "./localization-locale.mjs";

const plain = (value, maximum) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  [...value].length <= maximum &&
  !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(
    value,
  );

export function validateLocalization(localization, configuration) {
  if (localization == null) return;
  assert.ok(
    object(localization, ["version", "locales"]) &&
      localization.version === 1 &&
      configuration &&
      object(localization.locales, Object.keys(localization.locales ?? {})),
    "Invalid plugin localization declaration",
  );
  const locales = Object.entries(localization.locales);
  assert.ok(
    locales.length >= 1 && locales.length <= 32,
    "Plugin localization exceeds declaration limits",
  );
  const normalized = new Set();
  const canonicalLocales = Object.create(null);
  for (const [locale, pack] of locales) {
    assert.ok(
      isPluginLocalizationLocale(locale) &&
        !normalized.has(locale.toLowerCase()),
      "Invalid or duplicate localization locale",
    );
    normalized.add(locale.toLowerCase());
    assert.ok(
      object(pack, ["configuration"]) &&
        object(pack.configuration, ["groups", "fields"]),
      "Invalid localized configuration",
    );
    const groups =
      pack.configuration.groups === undefined ? {} : pack.configuration.groups;
    const fields =
      pack.configuration.fields === undefined ? {} : pack.configuration.fields;
    assert.ok(
      object(groups, Object.keys(groups ?? {})) &&
        object(fields, Object.keys(fields ?? {})),
      "Invalid localized configuration maps",
    );
    for (const [id, group] of Object.entries(groups)) {
      assert.ok(
        configuration.groups.some((candidate) => candidate.id === id) &&
          object(group, ["title"]) &&
          plain(group.title, 120),
        "Invalid localized group",
      );
    }
    const canonicalFields = Object.create(null);
    for (const [id, translated] of Object.entries(fields)) {
      const field = configuration.fields.find(
        (candidate) => candidate.id === id,
      );
      assert.ok(
        field &&
          object(translated, ["title", "description", "enumLabels"]) &&
          (translated.title == null || plain(translated.title, 120)) &&
          (translated.description == null ||
            plain(translated.description, 512)),
        "Invalid localized field",
      );
      const canonical = {};
      if (translated.title != null) canonical.title = translated.title;
      if (translated.description != null)
        canonical.description = translated.description;
      if (translated.enumLabels !== undefined) {
        assert.ok(
          object(
            translated.enumLabels,
            Object.keys(translated.enumLabels ?? {}),
          ),
          "Invalid localized enum labels",
        );
        for (const [value, label] of Object.entries(translated.enumLabels)) {
          assert.ok(
            field.schema.type === "string" &&
              field.schema.enum?.includes(value) &&
              plain(label, 120),
            "Invalid localized enum choice",
          );
        }
        if (Object.keys(translated.enumLabels).length)
          canonical.enumLabels = translated.enumLabels;
      }
      canonicalFields[id] = canonical;
    }
    // Match the host's serde representation, which omits empty optional maps
    // and null title/description overrides when enforcing the metadata budget.
    const canonical = {};
    if (Object.keys(groups).length) canonical.groups = groups;
    if (Object.keys(fields).length) canonical.fields = canonicalFields;
    canonicalLocales[locale] = { configuration: canonical };
  }
  assert.ok(
    Buffer.byteLength(
      JSON.stringify({ version: 1, locales: canonicalLocales }),
    ) <=
      256 * 1024,
    "Plugin localization exceeds declaration limits",
  );
}
