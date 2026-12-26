# South Africa eTenders Feed: CLI and MCP setup

Get **South African public-sector tenders** as clean JSON or CSV from National Treasury's official **eTenders open data API** (OCDS). Filter by date, keyword, buyer, province, category and closing date, and get direct links to bid documents.

This repo is a small command-line client (Node.js and Python, no dependencies) plus copy-paste MCP configuration for the [`juno-ventures/sa-etenders-feed`](https://apify.com/juno-ventures/sa-etenders-feed) Actor on Apify. The source data is published by National Treasury under the Open Data Commons PDDL.

- Actor: https://apify.com/juno-ventures/sa-etenders-feed
- Ready-made public task (open IT tenders, last 30 days): https://apify.com/juno-ventures/sa-etenders-feed/examples/sa-open-it-tenders-last-30d

## Quick start

You need an Apify account and API token ([Console > Settings > Integrations](https://console.apify.com/settings/integrations)). The Actor is pay per tender returned; see its pricing tab.

```bash
git clone https://github.com/juno-ventures/sa-etenders-feed-cli.git
cd sa-etenders-feed-cli
export APIFY_TOKEN=your_token

# Node.js 18+
node bin/sa-tenders.mjs --days 30 --keyword security,cleaning --province Gauteng
node bin/sa-tenders.mjs --days 1 --format csv --out new-tenders.csv

# Python 3.9+
python3 python/sa_tenders.py --days 3 --max 10 --format csv
```

Run `node bin/sa-tenders.mjs --help` for all filters. `--dry-run` prints the Actor input without calling Apify, and `--max-charge-usd` caps spend per run.

For a daily alert, schedule `--days 1` with cron or an Apify schedule.

## Output

One row per tender: `tenderNumber`, `title`, `description`, `buyer`, `province` (when the buyer is a provincial department), `category`, `method`, `publishedDate`, `closingDate`, `daysToClose`, `documents` (title and direct download URL), and stable ids `ocid` / `tenderId`.

The public API sometimes fails whole pages because of one broken record. The Actor splits failing pages down to single records and skips only the broken ones.

## Use it from an AI agent (MCP)

The Actor is exposed as a tool by the hosted [Apify MCP server](https://docs.apify.com/mcp). Pin it with the `tools` query parameter so the agent sees this Actor as its own tool, named `juno-ventures--sa-etenders-feed`, plus the run and dataset tools it needs to read results.

**Remote server (Claude, Claude Desktop, Cursor, Windsurf, VS Code and other clients that support Streamable HTTP).** OAuth opens a browser sign-in on first connect:

```json
{
  "mcpServers": {
    "apify": {
      "url": "https://mcp.apify.com?tools=juno-ventures/sa-etenders-feed"
    }
  }
}
```

Or pass your Apify API token instead of OAuth:

```json
{
  "mcpServers": {
    "apify": {
      "url": "https://mcp.apify.com?tools=juno-ventures/sa-etenders-feed",
      "headers": {
        "Authorization": "Bearer <APIFY_TOKEN>"
      }
    }
  }
}
```

**Local stdio server** (clients without remote MCP support):

```json
{
  "mcpServers": {
    "apify": {
      "command": "npx",
      "args": ["-y", "@apify/actors-mcp-server", "--tools", "juno-ventures/sa-etenders-feed"],
      "env": {
        "APIFY_TOKEN": "<APIFY_TOKEN>"
      }
    }
  }
}
```

Then ask, for example: *"What security tenders close in Gauteng this month?"*

Notes, checked against the Apify MCP server on 26 Dec 2026:

- Running Actors always needs authentication (OAuth or a token). Without it the server only offers Store and docs search.
- The older `?actors=juno-ventures/sa-etenders-feed` parameter still works and is merged into `tools`, but `tools` is the documented form.
- To load several Actors, comma-separate them: `?tools=juno-ventures/ats-jobs-scraper,juno-ventures/website-contact-extractor`.


## Notes

- Province is only known for provincial departments. For municipalities and state-owned companies, filter by buyer name.
- Not affiliated with National Treasury. Always confirm details in the official bid documents before bidding.

## Development

```bash
npm test
```

The tests run the CLI against a local mock of the Apify API, so they need no token.

## License

MIT
