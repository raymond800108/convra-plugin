// Is this module the script node was started with? Compares real paths, so a
// launch through a symlink (macOS /var → /private/var, a symlinked home or
// plugin cache) still counts — comparing the raw strings silently skipped the CLI.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function isMain(metaUrl) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
