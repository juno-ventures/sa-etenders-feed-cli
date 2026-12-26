#!/usr/bin/env python3
"""sa_tenders.py - South African government tenders from National Treasury eTenders via Apify."""
import argparse
import json
import sys

from apify_client import ApifyError, emit, run_actor_get_items, split_list, to_csv

ACTOR_ID = "juno-ventures~sa-etenders-feed"
CSV_COLUMNS = ["tenderNumber", "title", "buyer", "province", "category", "method", "publishedDate", "closingDate", "daysToClose", "documentCount"]


def build_input(a):
    inp = {}
    if a.days is not None:
        inp["daysBack"] = a.days
    if a.date_from:
        inp["dateFrom"] = a.date_from
    if a.date_to:
        inp["dateTo"] = a.date_to
    for attr, key in [("keyword", "keywords"), ("buyer", "buyerContains"), ("province", "provinces"), ("category", "categories")]:
        vals = split_list(getattr(a, attr))
        if vals:
            inp[key] = vals
    if a.include_closed:
        inp["onlyOpen"] = False
    if a.max is not None:
        inp["maxItems"] = a.max
    if a.raw:
        inp["includeRaw"] = True
    return inp


def main(argv=None):
    p = argparse.ArgumentParser(description="South African government tenders from National Treasury eTenders.")
    p.add_argument("--days", type=int)
    p.add_argument("--from", dest="date_from", help="YYYY-MM-DD")
    p.add_argument("--to", dest="date_to", help="YYYY-MM-DD")
    p.add_argument("--keyword", action="append")
    p.add_argument("--buyer", action="append")
    p.add_argument("--province", action="append")
    p.add_argument("--category", action="append")
    p.add_argument("--include-closed", action="store_true")
    p.add_argument("--max", type=int)
    p.add_argument("--raw", action="store_true")
    p.add_argument("--format", choices=["json", "csv"], default="json")
    p.add_argument("--out")
    p.add_argument("--max-charge-usd", type=float)
    p.add_argument("--timeout", type=int, default=300)
    p.add_argument("--dry-run", action="store_true", help="print the Actor input and exit")
    a = p.parse_args(argv)
    inp = build_input(a)
    if a.dry_run:
        print(json.dumps({"actorId": ACTOR_ID, "input": inp}, indent=2))
        return 0
    try:
        items = run_actor_get_items(ACTOR_ID, inp, a.timeout, a.max_charge_usd)
    except ApifyError as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    emit(to_csv(items, CSV_COLUMNS) if a.format == "csv" else json.dumps(items, indent=2, ensure_ascii=False) + "\n", a.out)
    print(f"{len(items)} tenders", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
