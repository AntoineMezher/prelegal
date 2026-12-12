import fs from "node:fs";
import path from "node:path";
import { parseNdaTemplates, type NdaTemplates } from "./nda/document";

/**
 * Finds the repo's shared templates/ dataset. Next.js bundles this file into .next/, so its own
 * location is not reliable; instead look relative to where `next build` / `next dev` runs:
 * normally frontend/ (dataset one level up), or the repo root (dataset right here).
 */
function templatesDir(): string {
  const candidates = [path.resolve(process.cwd(), "..", "templates"), path.resolve(process.cwd(), "templates")];
  const found = candidates.find((dir) => fs.existsSync(path.join(dir, "Mutual-NDA.md")));
  if (!found) {
    throw new Error(`Mutual NDA templates not found. Looked in:\n${candidates.join("\n")}`);
  }
  return found;
}

/**
 * Reads the Mutual NDA templates. Uses synchronous I/O so Next.js runs it while
 * prerendering at build time and bakes the text into the static page.
 */
export function loadMutualNdaTemplates(): NdaTemplates {
  const dir = templatesDir();
  const read = (filename: string) => fs.readFileSync(path.join(dir, filename), "utf-8");
  return parseNdaTemplates(read("Mutual-NDA-coverpage.md"), read("Mutual-NDA.md"));
}
