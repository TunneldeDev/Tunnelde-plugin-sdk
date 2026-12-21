/** Experimental public catalogue, excluding native paths and font bytes. */
export type FontReference =
  { source: "system"; family: string } | { source: "imported"; id: string };
export interface FontInfo {
  reference: FontReference;
  name: string;
  monospaced: boolean;
  format?: string;
  bytes?: number;
}
export interface FontCatalogue {
  version: 1;
  items: FontInfo[];
}
