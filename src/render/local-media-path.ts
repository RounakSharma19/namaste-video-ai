import { fileURLToPath } from "node:url";
import { isAbsolute, resolve } from "node:path";

/** Resolve a manifest media URI to a local path; remote fetching must be explicit. */
export function resolveLocalMediaPath(uri: string): string {
  if (typeof uri !== "string" || uri.trim().length === 0) throw new TypeError("Media URI must be a non-empty string");
  if (uri.startsWith("file:")) {
    try { return resolve(fileURLToPath(uri)); }
    catch { throw new TypeError("Invalid file URL: " + uri); }
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(uri)) {
    throw new TypeError("Only local filesystem paths and file URLs are supported: " + uri);
  }
  return isAbsolute(uri) ? resolve(uri) : resolve(process.cwd(), uri);
}
