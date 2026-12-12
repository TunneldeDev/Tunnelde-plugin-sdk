import type { PluginLocalization } from "@tunnelde/plugin-sdk/configuration/localization.mjs";
import type { PluginLocalization as UiLocalization } from "@tunnelde/plugin-sdk/tunnelde-ui.mjs";
import type { PluginLocalization as DomainLocalization } from "@tunnelde/plugin-sdk/ui/localization.mjs";

const metadata: PluginLocalization = {
  version: 1,
  locales: {
    "zh-CN": {
      configuration: {
        groups: { general: { title: "通用" } },
        fields: {
          indentation: {
            title: "缩进",
            description: "缩进方式",
            enumLabels: { "": "空值", editor: "遵循编辑器" },
          },
        },
      },
    },
    en: { configuration: {} },
    ja: { configuration: { fields: { indentation: {} } } },
  },
};

const uiMetadata: UiLocalization = metadata;
const domainMetadata: DomainLocalization = uiMetadata;
const configurationMetadata: PluginLocalization = domainMetadata;
// @ts-expect-error the UI entry preserves the literal metadata version
uiMetadata.version = 2;
// @ts-expect-error domain imports preserve the locale pack shape
domainMetadata.locales.en = {};

const manifest: { localization?: PluginLocalization } = {};
manifest.localization = configurationMetadata;
// @ts-expect-error only the version 1 metadata contract is supported
metadata.version = 2;
metadata.locales.en.configuration.fields = {
  // @ts-expect-error translations are labels, never executable metadata
  indentation: { script: "run.js" },
};
// @ts-expect-error group overrides require a title
metadata.locales.en.configuration.groups = { general: {} };
metadata.locales.en.configuration.fields = {
  // @ts-expect-error localized enum labels must remain strings
  indentation: { enumLabels: { editor: 1 } },
};
// @ts-expect-error a locale requires its configuration surface
metadata.locales.en = {};
// @ts-expect-error map omission uses an optional member
metadata.locales.en.configuration.fields = null;
// @ts-expect-error public normalized titles are strings
metadata.locales.en.configuration.fields = { indentation: { title: null } };
// @ts-expect-error unknown null-valued members are rejected
manifest.localization = { ...metadata, unknown: null };
