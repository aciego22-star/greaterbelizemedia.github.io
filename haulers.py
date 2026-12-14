#!/usr/bin/env python3
"""
haulers.py — split a carrier list into businesses whose customers can find
them by searching, and the rest.

Usage:
    python3 haulers.py prospects_trucking_CA_no_site.csv
    python3 haulers.py --self-test

Why this exists:
A website does not win freight. Loads come from load boards, brokers and
direct shipper contracts, so for a general freight carrier "you need a
website" is a pitch against the grain of the industry — which is why so many
of them have gone twenty years without one and are not wrong.

But a carrier list is not all freight carriers. A tow truck, a mover, a tree
service and a pool company all register with FMCSA because they run trucks,
and their customers absolutely do search for them. For that subset the
website pitch is as strong as it is for a roofer.

This sorts one from the other on the business name, and labels each row with
its trade and who its customer is, so the calling script can change per row.

No network, no API, no cost: it only reads a CSV that fmcsa.py already wrote.
"""

import argparse
import csv
import os
import re
import sys

# Ordered most-specific first: the first pattern that matches wins, so
# "A1 TOWING & CONSTRUCTION" lands in towing, not construction.
#
# "consumer" — a member of the public searches this and calls.
# "trade"    — another business (a GC, a developer, a site manager) finds and
#              vets them; a website helps, slightly less urgently.
# "freight"  — fed by brokers and load boards; a website wins them nothing.
SEGMENTS = [
    ("Towing / roadside",    "consumer", r"\bTOW\b|\bTOWING\b|\bRECOVERY\b|\bROADSIDE\b"),
    ("Moving / relocation",  "consumer", r"\bMOVER(S)?\b|\bMOVING\b|\bRELOCAT\w*|\bVAN LINES\b"),
    ("Tree service",         "consumer", r"\bTREE\b|\bARBOR\w*"),
    ("Landscaping / garden", "consumer", r"\bLANDSCAP\w*|\bGARDEN\w*|\bNURSER\w*"),
    ("Junk / debris removal","consumer", r"\bJUNK\b|\bDEBRIS\b|\bROLL ?OFF\b|\bDUMPSTER\b"),
    ("Septic / portable",    "consumer", r"\bSEPTIC\b|\bPORTABLE\b|\bSANITAT\w*"),
    ("Pool service",         "consumer", r"\bPOOL(S)?\b"),
    ("Plumbing",             "consumer", r"\bPLUMB\w*"),
    ("Roofing",              "consumer", r"\bROOF\w*"),
    ("Fencing",              "consumer", r"\bFENC\w*"),
    ("Pest control",         "consumer", r"\bPEST\b|\bEXTERMINAT\w*"),
    ("Passenger / limo",     "consumer", r"\bLIMO\w*|\bSHUTTLE\b|\bCHARTER\b|\bTOURS?\b"),
    ("Auto transport",       "consumer", r"\bAUTO TRANS\w*|\bCAR CARRIER\b|\bVEHICLE TRANS\w*"),
    ("Propane / water",      "consumer", r"\bPROPANE\b|\bFIREWOOD\b|\bWATER\b"),

    ("Paving / grading",     "trade",    r"\bPAVING\b|\bGRADING\b|\bSEAL ?COAT\w*"),
    ("Excavation / demo",    "trade",    r"\bEXCAVAT\w*|\bDEMOLITION\b|\bGRADE\b"),
    ("Concrete / aggregate", "trade",    r"\bCONCRETE\b|\bASPHALT\b|\bAGGREGATE\b|"
                                         r"\bGRAVEL\b|\bREADY ?MIX\b|\bMIX\b|\bSAND\b"),
    ("Crane / equipment",    "trade",    r"\bCRANE(S)?\b|\bEQUIPMENT RENTAL\b|\bRIGGING\b"),
    ("Construction",         "trade",    r"\bCONSTRUCTION\b|\bCONTRACTOR(S)?\b|\bBUILDER(S)?\b"),
    ("Dump / hauling",       "trade",    r"\bDUMP\b|\bHAUL\w*"),
    ("Storage",              "trade",    r"\bSTORAGE\b|\bWAREHOUS\w*"),
]

FREIGHT = ("General freight", "freight")

PITCH = {
    "consumer": "website — customers search for this trade",
    "trade": "website — contractors and GCs vet suppliers online",
    "freight": "AI phone agent — owner is driving, misses broker calls",
}


def classify(name):
    """Return (segment, customer) for a business name."""
    upper = (name or "").upper()
    for segment, customer, pattern in SEGMENTS:
        if re.search(pattern, upper):
            return segment, customer
    return FREIGHT


def split_rows(rows):
    """Tag every row and return (searchable, freight, tally)."""
    searchable, freight = [], []
    tally = {}
    for row in rows:
        segment, customer = classify(row.get("Business Name", ""))
        tagged = dict(row)
        tagged["Segment"] = segment
        tagged["Customer"] = customer
        tagged["Pitch"] = PITCH[customer]
        tally[segment] = tally.get(segment, 0) + 1
        (freight if customer == "freight" else searchable).append(tagged)
    return searchable, freight, tally


def write_csv(records, path, header):
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=header, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(records)
    return path


def self_test():
    failures = []

    def check(name, condition, detail=""):
        print(f"  {'PASS' if condition else 'FAIL'}  {name}"
              + ("" if condition else f" {detail}"))
        if not condition:
            failures.append(name)

    print("Hauler segmentation self-test")

    # Consumer-facing trades
    for name, expected in [
        ("KARS TOWING & TRANSPORT INC", "Towing / roadside"),
        ("2MAN MOVING SERVICES INC", "Moving / relocation"),
        ("RODS TREE SERVICE", "Tree service"),
        ("GREEN VALLEY LANDSCAPING LLC", "Landscaping / garden"),
        ("A CUT ABOVE LIMOUSINE SERVICES LLC", "Passenger / limo"),
        ("BLUE WAVE POOL SERVICE", "Pool service"),
        ("VALLEY SEPTIC PUMPING", "Septic / portable"),
    ]:
        seg, cust = classify(name)
        check(f"{expected.lower()} detected", seg == expected and cust == "consumer",
              f"got {seg}/{cust}")

    # Trade-facing
    seg, cust = classify("VILLALOBOS CONCRETE INC")
    check("concrete is trade-facing", seg == "Concrete / aggregate" and cust == "trade",
          f"{seg}/{cust}")
    seg, cust = classify("STONECIPHER CONSTRUCTION COMPANY INC")
    check("construction is trade-facing", cust == "trade", f"{seg}/{cust}")

    # Plain freight must NOT be called searchable — this is the whole point.
    for name in ("DHINDSA EXPRESS INC", "SHAN EXPRESS INC", "2KR LOGISTICS LLC",
                 "HARKANWAL S CHAHAL", "GGS FREIGHT INC", "MS TRANSLINES INC"):
        seg, cust = classify(name)
        check(f"freight carrier not mis-sold a website: {name[:22]}",
              cust == "freight", f"got {seg}")

    # Ordering: a towing company that also does construction is towing.
    seg, _ = classify("A1 TOWING AND CONSTRUCTION")
    check("most specific segment wins", seg == "Towing / roadside", seg)

    # Word boundaries must not fire on substrings.
    check("STREET does not match TREE", classify("STREET LINE TRANS INC")[1] == "freight",
          str(classify("STREET LINE TRANS INC")))
    check("TOWER does not match TOW", classify("TOWER TRANSPORT INC")[1] == "freight",
          str(classify("TOWER TRANSPORT INC")))
    check("blank name falls through to freight", classify("")[1] == "freight")
    check("missing name does not crash", classify(None)[1] == "freight")

    # Splitting keeps every row and tags each one.
    rows = [{"Business Name": "ACE TOWING"}, {"Business Name": "BIG RIG LOGISTICS"},
            {"Business Name": "XYZ CONCRETE"}]
    searchable, freight, tally = split_rows(rows)
    check("rows split without loss", len(searchable) + len(freight) == len(rows))
    check("two searchable", len(searchable) == 2, str(len(searchable)))
    check("one freight", len(freight) == 1, str(len(freight)))
    check("tally counts every row", sum(tally.values()) == len(rows))
    check("pitch attached", all("Pitch" in r for r in searchable + freight))
    check("original columns preserved",
          searchable[0]["Business Name"] == "ACE TOWING")
    check("source rows not mutated", "Segment" not in rows[0])

    print()
    if failures:
        print(f"{len(failures)} check(s) FAILED: {', '.join(failures)}")
        sys.exit(1)
    print("All checks passed.")


def main():
    parser = argparse.ArgumentParser(
        description="Split a carrier list into businesses customers can search "
                    "for, and broker-fed freight carriers.")
    parser.add_argument("input", nargs="?", help="a CSV written by fmcsa.py")
    parser.add_argument("--output", help="where to write the searchable list")
    parser.add_argument("--also-freight", action="store_true",
                        help="write the freight carriers to their own file too")
    parser.add_argument("--self-test", action="store_true",
                        help="check the logic offline and exit")
    args = parser.parse_args()

    if args.self_test:
        self_test()
        return
    if not args.input:
        parser.error("give a CSV written by fmcsa.py (or use --self-test)")
    if not os.path.exists(args.input):
        print(f"No such file: {args.input}")
        sys.exit(1)

    with open(args.input, newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        rows = list(reader)
        header = list(reader.fieldnames or [])
    if not rows:
        print(f"{args.input} is empty.")
        return

    searchable, freight, tally = split_rows(rows)
    out_header = header[:]
    for extra in ("Segment", "Customer", "Pitch"):
        if extra not in out_header:
            out_header.insert(0, extra)

    print(f"Read {len(rows)} carriers from {args.input}\n")
    for customer in ("consumer", "trade"):
        group = [s for s, c, _ in SEGMENTS if c == customer]
        subtotal = sum(tally.get(s, 0) for s in group)
        print(f"{customer.upper()}-FACING — {subtotal}")
        for segment in group:
            if tally.get(segment):
                print(f"    {segment:<24} {tally[segment]:>5}")
        print()
    print(f"General freight (AI phone agent, not a website): {len(freight)}")
    print(f"Searchable businesses (website pitch)          : {len(searchable)}")
    print()

    stem = os.path.splitext(os.path.basename(args.input))[0]
    out = args.output or f"{stem}_searchable.csv"
    print("Saved to:", write_csv(searchable, out, out_header))
    if args.also_freight:
        print("Saved to:", write_csv(freight, f"{stem}_freight.csv", out_header))


if __name__ == "__main__":
    main()
