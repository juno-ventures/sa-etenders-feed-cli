#!/usr/bin/env node
import { fileURLToPath } from "node:url";
// sa-tenders: South African public-sector tenders from National Treasury's eTenders open data,
// through the juno-ventures/sa-etenders-feed Actor on Apify.
import { writeFileSync } from "node:fs";
import { runActorGetItems, toCsv, parseArgs, list, ApifyError } from "../lib/apify-client.mjs";

export const ACTOR_ID = "juno-ventures~sa-etenders-feed";

const HELP = `sa-tenders - South African government tenders from National Treasury eTenders (OCDS open data)

Usage:
  sa-tenders [options]

Options:
  --days <n>               Look back N days (default 7)
  --from <YYYY-MM-DD>      Start date (overrides --days)
  --to <YYYY-MM-DD>        End date
  --keyword <words>        Match tender number or description (comma-separated, repeatable)
  --buyer <text>           Buyer name contains (e.g. Eskom, Transnet)
  --province <names>       Eastern Cape, Free State, Gauteng, KwaZulu-Natal, Limpopo, Mpumalanga,
                           North West, Northern Cape, Western Cape, National
  --category <names>       goods, services, works, unspecified
  --include-closed         Also return tenders whose closing date has passed
  --max <n>                Max tenders returned (default 200)
  --raw                    Attach the full original OCDS record
  --format <json|csv>      Output format (default json)
  --out <file>             Write to a file instead of stdout
  --max-charge-usd <n>     Stop charging after this many USD (Apify maxTotalChargeUsd)
  --timeout <secs>         Max seconds to wait for the run (default 300)
  --dry-run                Print the Actor input JSON and exit without calling Apify
  -h, --help               Show this help

Environment:
  APIFY_TOKEN              Your Apify API token (required unless --dry-run)

Examples:
  sa-tenders --days 30 --keyword security,cleaning --province Gauteng
  sa-tenders --days 1 --format csv --out new-tenders.csv
`;

const BOOLS = ["include-closed", "raw", "dry-run", "help", "h"];

function int(v, name) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} must be a non-negative integer`);
  return n;
}

function date(v, name) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new Error(`${name} must be YYYY-MM-DD`);
  return String(v);
}

export function buildInput(args) {
  if (args._.length) throw new Error(`Unexpected argument: ${args._[0]}. Use options, see --help.`);
  const input = {};
  if (args.days !== undefined) input.daysBack = int(args.days, "--days");
  if (args.from) input.dateFrom = date(args.from, "--from");
  if (args.to) input.dateTo = date(args.to, "--to");
  if (args.keyword) input.keywords = list(args.keyword);
  if (args.buyer) input.buyerContains = list(args.buyer);
  if (args.province) input.provinces = list(args.province);
  if (args.category) input.categories = list(args.category);
  if (args["include-closed"]) input.onlyOpen = false;
  if (args.max !== undefined) input.maxItems = int(args.max, "--max");
  if (args.raw) input.includeRaw = true;
  return input;
}

export const CSV_COLUMNS = ["tenderNumber", "title", "buyer", "province", "category", "method", "publishedDate", "closingDate", "daysToClose", "documentCount"];

async function main() {
  const args = parseArgs(process.argv.slice(2), BOOLS);
  if (args.help || args.h) {
    process.stdout.write(HELP);
    return;
  }
  const input = buildInput(args);
  if (args["dry-run"]) {
    process.stdout.write(JSON.stringify({ actorId: ACTOR_ID, input }, null, 2) + "\n");
    return;
  }
  const format = args.format || "json";
  if (!["json", "csv"].includes(format)) throw new Error("--format must be json or csv");
  const items = await runActorGetItems(ACTOR_ID, input, {
    timeoutSecs: args.timeout ? int(args.timeout, "--timeout") : 300,
    maxTotalChargeUsd: args["max-charge-usd"] ? Number(args["max-charge-usd"]) : undefined,
  });
  const text = format === "csv" ? toCsv(items, CSV_COLUMNS) : JSON.stringify(items, null, 2) + "\n";
  if (args.out) writeFileSync(String(args.out), text);
  else process.stdout.write(text);
  process.stderr.write(`${items.length} tenders\n`);
}

import { realpathSync } from "node:fs";

// Only run when executed directly, so tests can import buildInput.
const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) main().catch((err) => {
  process.stderr.write(`error: ${err.message}\n`);
  process.exit(1);
});
