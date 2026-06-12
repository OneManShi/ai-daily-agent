import { loadConfig } from "./config.js";
import { run } from "./pipeline.js";

try {
  const config = loadConfig();
  await run(config);
} catch (err) {
  console.error("[fatal]", err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
