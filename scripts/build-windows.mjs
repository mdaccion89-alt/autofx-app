import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const releaseDir = process.env.AUTOFX_RELEASE_DIR || "release";
const electronBuilderCli = fileURLToPath(
  new URL("../node_modules/electron-builder/cli.js", import.meta.url),
);

const result = spawnSync(
  process.execPath,
  [
    electronBuilderCli,
    "--win",
    "nsis",
    "portable",
    "--x64",
    "--publish=never",
    `--config.directories.output=${releaseDir}`,
  ],
  { stdio: "inherit" },
);

if (result.error) {
  throw result.error;
}

process.exitCode = result.status ?? 1;
