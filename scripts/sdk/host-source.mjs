import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Support grouped hosts and released hosts with the original source layout. */
export async function readHostSource(applicationDirectory, grouped, legacy) {
  try {
    return await readFile(join(applicationDirectory, grouped), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return readFile(join(applicationDirectory, legacy), "utf8");
  }
}
