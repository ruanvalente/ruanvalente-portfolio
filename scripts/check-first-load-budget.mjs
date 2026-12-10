import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const BUDGET_KB = 165;

const ROUTE_LINE =
  /^\s*[├┌└]\s*[○ƒ]\s+\/\s+[\d.]+\s*(?:B|kB|MB)\s+([\d.]+)\s*(B|kB|MB)\s*$/;

function toKilobytes(value, unit) {
  if (unit === "B") return value / 1024;
  if (unit === "MB") return value * 1024;
  return value;
}

export function parseFirstLoadJs(log) {
  for (const line of log.split("\n")) {
    const match = ROUTE_LINE.exec(line);
    if (match) {
      return toKilobytes(Number(match[1]), match[2]);
    }
  }
  return null;
}

function missingTableMessage(logPath, log) {
  if (log.includes("Failed to compile")) {
    return `First Load JS for route / not found in ${logPath}; the build failed (see "Failed to compile" in the log).`;
  }
  return `First Load JS for route / not found in ${logPath}; the build output may have changed format or the build failed.`;
}

function main() {
  const logPath = process.argv[2];
  if (!logPath) {
    console.error(
      "Usage: node scripts/check-first-load-budget.mjs <next-build.log>"
    );
    process.exit(2);
  }

  let log;
  try {
    log = readFileSync(logPath, "utf8");
  } catch (error) {
    console.error(`Cannot read build log ${logPath}: ${error.message}`);
    process.exit(1);
  }
  const firstLoadKb = parseFirstLoadJs(log);

  if (firstLoadKb === null) {
    console.error(missingTableMessage(logPath, log));
    process.exit(1);
  }

  if (firstLoadKb > BUDGET_KB) {
    console.error(
      `First Load JS for / is ${firstLoadKb} kB, over the ${BUDGET_KB} kB budget.`
    );
    process.exit(1);
  }

  console.log(
    `First Load JS for / is ${firstLoadKb} kB (budget ${BUDGET_KB} kB).`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
