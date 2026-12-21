import type { FontCatalogue } from "./fonts.mjs";

export interface SettingsMethodMap {
  "fonts.catalogue": [Record<string, never>, FontCatalogue];
  "settings.get": [Record<string, never>, Record<string, unknown>];
  "settings.update": [
    { patch: Record<string, unknown> },
    Record<string, unknown>,
  ];
}
