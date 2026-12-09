#!/usr/bin/env python3
"""
fmcsa.py — mode 4 of the prospecting tool.

Finds owner-operated trucking companies from the public FMCSA motor carrier
census, so they can be approached about a first website or a rebuild.

Usage:
    python3 fmcsa.py CA                          # whole state, default slice
    python3 fmcsa.py CA --city BAKERSFIELD       # one city
    python3 fmcsa.py CA --max-units 1            # strictly one-truck carriers
    python3 fmcsa.py --self-test                 # offline check of the logic

Why not Google Places for this:
Places has no concept of ownership structure or fleet size, and a one-truck
carrier usually has no storefront, no Google Business Profile, and a
residential address. Searching Places for "trucking company" returns
brokers, big fleets, repair shops and CDL schools — not owner-operators.

The FMCSA census carries the field Places lacks: power units (trucks) and
driver count. One power unit and one driver is the working definition of an
owner-operator. The data is free, so this mode spends no Google API quota.

Neither census dataset has a website field, so "who has no website" is
answered from the email domain instead:
  * a free provider (gmail/yahoo/hotmail...) or no email at all
      -> no business domain, so in practice no website -> NEW BUILD prospect
  * the carrier's own domain
      -> they own a domain, so there is probably a site -> REBUILD prospect,
         written with a Website column so site_age.py can check its age.

Nothing is ever sent to these carriers. This is research and qualification
only; no email addresses are guessed or constructed.
"""

import argparse
import csv
import datetime as dt
import os
import re
import sys
import time

import requests

from places_search import safe_filename_part

BASE_URL = "https://data.transportation.gov/resource/{}.json"

# Carrier contact details + fleet size, and the one dataset carrying email.
SMS_DATASET = "kjg3-diqy"
# Adds the operating status code, which the contact dataset does not have.
CENSUS_DATASET = "az4n-8mr2"

PAGE_SIZE = 10000      # rows per request; Socrata allows more, this is polite
REQUEST_DELAY = 0.5    # seconds between pages
REQUEST_TIMEOUT = 60
MAX_PAGES = 200        # hard stop so a bad filter cannot page forever
RATE_LIMIT_RETRIES = 4   # the portal throttles anonymous callers
RATE_LIMIT_BACKOFF = 20  # seconds, multiplied by the attempt number

DEFAULT_MONTHS = 24    # only carriers whose MCS-150 was filed this recently
DEFAULT_MAX_UNITS = 3
DEFAULT_MIN_UNITS = 1

# Some registered carriers are not trucking businesses at all — a water
# utility, an HVAC supplier or an appliance repair firm that happens to run
# a couple of trucks. They show up as a small fleet carrying far more drivers
# than trucks. Two drivers per truck is normal in trucking (team driving);
# ten is a company whose trucks are incidental to its real work.
DEFAULT_MAX_DRIVERS_PER_UNIT = 3.0

# An optional free Socrata token lifts the anonymous rate limit (HTTP 429).
# Read from the environment only — never stored in this file.
APP_TOKEN_VAR = "SOCRATA_APP_TOKEN"

# Free mailbox providers. Matched on the first label of the domain so that
# international variants (yahoo.es, hotmail.com.mx, live.co.uk) are caught too.
FREE_PROVIDERS = {
    "gmail", "googlemail", "yahoo", "ymail", "rocketmail", "hotmail", "outlook",
    "live", "msn", "aol", "aim", "icloud", "me", "mac", "protonmail", "proton",
    "gmx", "mail", "yandex", "zoho", "fastmail", "hushmail", "inbox", "juno",
    "earthlink", "comcast", "sbcglobal", "att", "verizon", "bellsouth", "cox",
    "charter", "pacbell", "roadrunner", "rr", "netzero", "frontier", "windstream",
}

EMAIL_RE = re.compile(r"^[^@\s]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})$")

MONTHS = {
    "JAN": 1, "FEB": 2, "MAR": 3, "APR": 4, "MAY": 5, "JUN": 6,
    "JUL": 7, "AUG": 8, "SEP": 9, "OCT": 10, "NOV": 11, "DEC": 12,
}

OUTPUT_HEADER = [
    "Business Name", "DBA Name", "Address", "City", "ZIP", "Phone",
    "Email", "Email Type", "Website", "Power Units", "Drivers",
    "DOT Number", "Carrier Operation", "MCS-150 Date", "Category",
]

CARRIER_OPERATION = {
    "A": "Interstate",
    "B": "Intrastate hazmat",
    "C": "Intrastate non-hazmat",
}


# ---------------------------------------------------------------------------
# Pure helpers (no network, so the self-test can cover them)
# ---------------------------------------------------------------------------

def to_int(value):
    """Socrata returns numbers as strings; return an int or None."""
    try:
        return int(str(value).strip())
    except (TypeError, ValueError):
        return None


def parse_mcs150_date(value):
    """Parse the census date format 'DD-MON-YY' (e.g. 12-FEB-26) to a date.

    The field is stored as TEXT, not a date, so it cannot be compared in
    SoQL — a string comparison on '12-FEB-26' is meaningless. Filtering on
    it therefore happens here, after the rows are downloaded.
    """
    if not value:
        return None
    parts = str(value).strip().upper().split("-")
    if len(parts) != 3:
        return None
    day, mon, year = parts
    if mon not in MONTHS:
        return None
    try:
        # Two-digit years: the MCS-150 form predates nothing earlier than 2000.
        return dt.date(2000 + int(year), MONTHS[mon], int(day))
    except ValueError:
        return None


def email_domain(address):
    """Return the lowercase domain of a well-formed address, else ''."""
    if not address:
        return ""
    match = EMAIL_RE.match(str(address).strip())
    return match.group(1).lower() if match else ""


def classify_email(address):
    """'none', 'free provider' or 'own domain' — our stand-in for 'has a site'."""
    domain = email_domain(address)
    if not domain:
        return "none"
    first_label = domain.split(".")[0]
    return "free provider" if first_label in FREE_PROVIDERS else "own domain"


def derive_website(address):
    """Best-guess homepage for a carrier that owns its mail domain.

    Only ever derived from a domain the carrier demonstrably already uses;
    no address or domain is invented. Returns '' for free providers, so a
    guessed URL never reaches the new-build list.
    """
    if classify_email(address) != "own domain":
        return ""
    return "http://" + email_domain(address)


def build_where(state, min_units, max_units, city, units_field):
    """Compose the SoQL filter. Numeric fields are text, so cast them."""
    clauses = [f"phy_state='{state.upper()}'"]
    # ::number is required or Socrata rejects the comparison as a type mismatch.
    clauses.append(f"{units_field}::number between {min_units} and {max_units}")
    if city:
        clauses.append(f"upper(phy_city)='{city.upper()}'")
    return " AND ".join(clauses)


def drivers_per_unit(row):
    """Drivers divided by power units, or None if either is unusable."""
    units = to_int(row.get("nbr_power_unit"))
    drivers = to_int(row.get("driver_total"))
    if not units or units < 1 or drivers is None:
        return None
    return drivers / units


def trucks_incidental(row, ratio_limit):
    """True if this looks like a non-trucking business that owns a few trucks.

    Kept deliberately loose: a real two-truck carrier with team drivers sits
    at about 2 drivers per truck and must survive this test.
    """
    if not ratio_limit:
        return False
    ratio = drivers_per_unit(row)
    return ratio is not None and ratio > ratio_limit


def recent_enough(row, cutoff):
    """True if this carrier's MCS-150 was filed on or after the cutoff."""
    if cutoff is None:
        return True
    filed = parse_mcs150_date(row.get("mcs150_date"))
    return filed is not None and filed >= cutoff


def cutoff_date(months, today=None):
    """The earliest acceptable MCS-150 date, or None for no limit."""
    if not months:
        return None
    today = today or dt.date.today()
    # Approximate a month as 30 days; precision is not meaningful here.
    return today - dt.timedelta(days=30 * months)


def tidy(value):
    return str(value).strip() if value else ""


# ---------------------------------------------------------------------------
# Socrata access
# ---------------------------------------------------------------------------

def fetch_rows(session, dataset, select, where, order="dot_number", label=""):
    """Page through a dataset with $limit/$offset.

    Returns the rows collected. If a page fails, whatever was already
    collected is kept and returned, matching fetch_places() in
    places_search.py.
    """
    rows = []
    headers = {}
    token = os.environ.get(APP_TOKEN_VAR)
    if token:
        headers["X-App-Token"] = token

    url = BASE_URL.format(dataset)
    page = 0
    attempt = 0

    while page < MAX_PAGES:
        params = {
            "$select": select,
            "$where": where,
            "$order": order,
            "$limit": PAGE_SIZE,
            "$offset": page * PAGE_SIZE,
        }
        if page or attempt:
            time.sleep(REQUEST_DELAY)

        try:
            response = session.get(url, params=params, headers=headers,
                                   timeout=REQUEST_TIMEOUT)
        except requests.RequestException as exc:
            # A reset mid-transfer is usually transient; retry the same page.
            if attempt < RATE_LIMIT_RETRIES:
                wait = RATE_LIMIT_BACKOFF * (attempt + 1)
                print(f"  Network error ({exc.__class__.__name__}) — "
                      f"waiting {wait}s and retrying")
                time.sleep(wait)
                attempt += 1
                continue
            print(f"  Network error talking to the FMCSA dataset: {exc}")
            break

        if response.status_code == 429:
            # The portal throttles anonymous callers. Back off and retry the
            # same page rather than losing the run.
            if attempt < RATE_LIMIT_RETRIES:
                wait = RATE_LIMIT_BACKOFF * (attempt + 1)
                print(f"  Rate limited (HTTP 429) — waiting {wait}s and retrying")
                time.sleep(wait)
                attempt += 1
                continue
            print("  Still rate limited by the data portal (HTTP 429).")
            if not token:
                print(f"  A free app token in ${APP_TOKEN_VAR} lifts this limit.")
            break

        if not response.ok:
            # Socrata reports errors as {"message": ..., "errorCode": ...}
            try:
                message = response.json().get("message", response.text)
            except ValueError:
                message = response.text
            print(f"  FMCSA data error (HTTP {response.status_code}): {message}")
            break

        try:
            batch = response.json()
        except ValueError:
            print("  Could not read the response as JSON.")
            break

        if not isinstance(batch, list):
            print(f"  Unexpected response: {str(batch)[:200]}")
            break

        rows.extend(batch)
        print(f"  {label}page {page + 1}: {len(batch)} rows "
              f"({len(rows)} so far)")

        if len(batch) < PAGE_SIZE:
            break  # last page

        page += 1
        attempt = 0  # a good page clears the retry budget

    return rows


def active_dot_numbers(session, state, min_units, max_units, city):
    """DOT numbers of carriers the census marks as active (status_code 'A').

    The contact dataset carries no status, and roughly a third of census
    records are inactive, so this set is used to drop dead carriers.
    """
    where = build_where(state, min_units, max_units, city, "power_units")
    where += " AND status_code='A'"
    rows = fetch_rows(session, CENSUS_DATASET, "dot_number", where,
                      label="status ")
    return {tidy(r.get("dot_number")) for r in rows if r.get("dot_number")}


def fetch_carriers(session, state, min_units, max_units, city):
    """Carrier contact rows (name, address, phone, email, fleet size)."""
    select = ",".join([
        "dot_number", "legal_name", "dba_name", "phy_street", "phy_city",
        "phy_state", "phy_zip", "telephone", "email_address",
        "nbr_power_unit", "driver_total", "carrier_operation", "mcs150_date",
    ])
    where = build_where(state, min_units, max_units, city, "nbr_power_unit")
    return fetch_rows(session, SMS_DATASET, select, where, label="carrier ")


# ---------------------------------------------------------------------------
# Assembling the output
# ---------------------------------------------------------------------------

def build_record(row):
    """Turn a raw census row into our output shape."""
    email = tidy(row.get("email_address"))
    operation = tidy(row.get("carrier_operation")).upper()
    return {
        "Business Name": tidy(row.get("legal_name")),
        "DBA Name": tidy(row.get("dba_name")),
        "Address": tidy(row.get("phy_street")),
        "City": tidy(row.get("phy_city")).title(),
        "ZIP": tidy(row.get("phy_zip")),
        "Phone": tidy(row.get("telephone")),
        "Email": email,
        "Email Type": classify_email(email),
        "Website": derive_website(email),
        "Power Units": tidy(row.get("nbr_power_unit")),
        "Drivers": tidy(row.get("driver_total")),
        "DOT Number": tidy(row.get("dot_number")),
        "Carrier Operation": CARRIER_OPERATION.get(operation, operation),
        "MCS-150 Date": tidy(row.get("mcs150_date")),
        "Category": "owner-operator trucking",
    }


def select_prospects(rows, active=None, cutoff=None,
                     ratio_limit=DEFAULT_MAX_DRIVERS_PER_UNIT,
                     max_drivers=None):
    """Filter, de-duplicate and split rows into new-build and rebuild lists.

    `active` is a set of DOT numbers known to be active, or None to skip the
    status check. `cutoff` is the earliest acceptable MCS-150 date.
    `ratio_limit` drops carriers whose trucks look incidental to another
    business. `max_drivers` is an optional hard ceiling for callers who want
    the strictest owner-operator reading.
    """
    stats = {"raw": len(rows), "inactive": 0, "stale": 0, "duplicate": 0,
             "incidental": 0, "too_many_drivers": 0}
    seen = set()
    no_site, has_domain = [], []

    for row in rows:
        dot = tidy(row.get("dot_number"))
        if active is not None and dot not in active:
            stats["inactive"] += 1
            continue
        if not recent_enough(row, cutoff):
            stats["stale"] += 1
            continue
        if trucks_incidental(row, ratio_limit):
            stats["incidental"] += 1
            continue
        if max_drivers is not None:
            drivers = to_int(row.get("driver_total"))
            if drivers is not None and drivers > max_drivers:
                stats["too_many_drivers"] += 1
                continue
        if dot in seen:
            stats["duplicate"] += 1
            continue
        seen.add(dot)

        record = build_record(row)
        if record["Email Type"] == "own domain":
            has_domain.append(record)
        else:
            no_site.append(record)

    stats["no_site"] = len(no_site)
    stats["has_domain"] = len(has_domain)
    return no_site, has_domain, stats


def write_csv(records, path):
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=OUTPUT_HEADER)
        writer.writeheader()
        for record in records:
            writer.writerow(record)
    return path


# ---------------------------------------------------------------------------
# Offline self-test
# ---------------------------------------------------------------------------

def self_test():
    failures = []

    def check(name, condition, detail=""):
        print(f"  {'PASS' if condition else 'FAIL'}  {name}"
              + ("" if condition else f" {detail}"))
        if not condition:
            failures.append(name)

    print("FMCSA prospecting self-test")

    # --- email classification -------------------------------------------
    check("gmail is a free provider",
          classify_email("CHAHALTRUCKING2009@GMAIL.COM") == "free provider")
    check("own domain detected",
          classify_email("OFFICE@POWELLOIL.COM") == "own domain",
          classify_email("OFFICE@POWELLOIL.COM"))
    check("blank email is 'none'", classify_email("") == "none")
    check("malformed email is 'none'", classify_email("not-an-email") == "none")
    check("international free variant caught",
          classify_email("juan@hotmail.com.mx") == "free provider")
    check("yahoo.es caught",
          classify_email("ana@yahoo.es") == "free provider")
    check("a company whose name starts like a provider is not free",
          classify_email("info@attwoodtrucking.com") == "own domain")
    check("domain extracted lowercase",
          email_domain("Info@Example.COM") == "example.com")

    # --- website derivation ---------------------------------------------
    check("website derived from own domain",
          derive_website("OFFICE@POWELLOIL.COM") == "http://powelloil.com")
    check("no website invented for gmail users",
          derive_website("x@gmail.com") == "")
    check("no website invented when email is blank",
          derive_website("") == "")

    # --- numeric parsing of text fields ---------------------------------
    check("string number parsed", to_int("1") == 1)
    check("padded string number parsed", to_int(" 12 ") == 12)
    check("blank number is None", to_int("") is None)
    check("non-numeric is None", to_int("N/A") is None)

    # --- the DD-MON-YY date field ---------------------------------------
    check("census date parsed", parse_mcs150_date("12-FEB-26") == dt.date(2026, 2, 12))
    check("another census date parsed",
          parse_mcs150_date("30-MAY-24") == dt.date(2024, 5, 30))
    check("lowercase month parsed", parse_mcs150_date("01-jan-25") == dt.date(2025, 1, 1))
    check("blank date is None", parse_mcs150_date("") is None)
    check("garbage date is None", parse_mcs150_date("2024-05-30") is None)
    check("impossible date is None", parse_mcs150_date("31-FEB-24") is None)

    cutoff = cutoff_date(24, today=dt.date(2026, 12, 9))
    check("24-month cutoff is in the past", cutoff < dt.date(2026, 12, 9))
    check("recent filing passes", recent_enough({"mcs150_date": "12-FEB-26"}, cutoff))
    check("old filing fails", not recent_enough({"mcs150_date": "01-JAN-10"}, cutoff))
    check("unparseable filing fails when a cutoff is set",
          not recent_enough({"mcs150_date": ""}, cutoff))
    check("no cutoff keeps everything",
          recent_enough({"mcs150_date": ""}, None))

    # --- SoQL filter construction ---------------------------------------
    where = build_where("ca", 1, 3, None, "nbr_power_unit")
    check("state upper-cased in filter", "phy_state='CA'" in where, where)
    check("numeric cast present", "nbr_power_unit::number between 1 and 3" in where, where)
    check("no city clause when no city given", "phy_city" not in where, where)
    where_city = build_where("CA", 1, 1, "bakersfield", "nbr_power_unit")
    check("city clause upper-cased",
          "upper(phy_city)='BAKERSFIELD'" in where_city, where_city)

    # --- "is this even a trucking business?" ratio ----------------------
    limit = DEFAULT_MAX_DRIVERS_PER_UNIT
    check("one truck one driver is a trucking business",
          not trucks_incidental({"nbr_power_unit": "1", "driver_total": "1"}, limit))
    check("two trucks with team drivers survives",
          not trucks_incidental({"nbr_power_unit": "2", "driver_total": "4"}, limit))
    check("three trucks six drivers survives",
          not trucks_incidental({"nbr_power_unit": "3", "driver_total": "6"}, limit))
    check("a water utility with 2 trucks and 10 drivers is dropped",
          trucks_incidental({"nbr_power_unit": "2", "driver_total": "10"}, limit))
    check("2 trucks and 32 drivers is dropped",
          trucks_incidental({"nbr_power_unit": "2", "driver_total": "32"}, limit))
    check("ratio of zero is fine",
          not trucks_incidental({"nbr_power_unit": "1", "driver_total": "0"}, limit))
    check("unusable fleet size is not dropped",
          not trucks_incidental({"nbr_power_unit": "", "driver_total": "5"}, limit))
    check("ratio limit of 0 disables the test",
          not trucks_incidental({"nbr_power_unit": "2", "driver_total": "99"}, 0))
    check("drivers per unit computed", drivers_per_unit(
        {"nbr_power_unit": "2", "driver_total": "5"}) == 2.5)
    check("drivers per unit guards divide-by-zero", drivers_per_unit(
        {"nbr_power_unit": "0", "driver_total": "5"}) is None)

    # --- selection, splitting, dedup, status ----------------------------
    rows = [
        # active, recent, gmail -> new-build prospect
        {"dot_number": "1", "legal_name": "ONE TRUCK LLC", "email_address": "a@gmail.com",
         "nbr_power_unit": "1", "driver_total": "1", "mcs150_date": "12-FEB-26",
         "phy_city": "FRESNO", "carrier_operation": "A"},
        # active, recent, own domain -> rebuild prospect
        {"dot_number": "2", "legal_name": "TWO HAUL INC", "email_address": "b@twohaul.com",
         "nbr_power_unit": "2", "driver_total": "2", "mcs150_date": "30-MAY-25",
         "phy_city": "FRESNO", "carrier_operation": "C"},
        # active, recent, no email at all -> still a new-build prospect
        {"dot_number": "3", "legal_name": "THREE TRANSPORT", "email_address": "",
         "nbr_power_unit": "1", "driver_total": "1", "mcs150_date": "01-JUN-26",
         "phy_city": "FRESNO", "carrier_operation": "A"},
        # NOT in the active set -> must be dropped
        {"dot_number": "4", "legal_name": "DEAD CARRIER", "email_address": "d@gmail.com",
         "nbr_power_unit": "1", "driver_total": "1", "mcs150_date": "01-JUN-26",
         "phy_city": "FRESNO", "carrier_operation": "A"},
        # active but filed far too long ago -> dropped as stale
        {"dot_number": "5", "legal_name": "STALE CARRIER", "email_address": "e@gmail.com",
         "nbr_power_unit": "1", "driver_total": "1", "mcs150_date": "01-JAN-09",
         "phy_city": "FRESNO", "carrier_operation": "A"},
        # duplicate DOT number -> counted once
        {"dot_number": "1", "legal_name": "ONE TRUCK LLC", "email_address": "a@gmail.com",
         "nbr_power_unit": "1", "driver_total": "1", "mcs150_date": "12-FEB-26",
         "phy_city": "FRESNO", "carrier_operation": "A"},
    ]
    active = {"1", "2", "3", "5"}
    no_site, has_domain, stats = select_prospects(rows, active=active, cutoff=cutoff)

    check("inactive carrier never reaches output",
          all(r["Business Name"] != "DEAD CARRIER" for r in no_site + has_domain))
    check("inactive counted", stats["inactive"] == 1, str(stats))
    check("stale carrier dropped",
          all(r["Business Name"] != "STALE CARRIER" for r in no_site + has_domain))
    check("stale counted", stats["stale"] == 1, str(stats))
    check("duplicate DOT counted once", stats["duplicate"] == 1, str(stats))
    check("two new-build prospects", len(no_site) == 2, str(len(no_site)))
    check("one rebuild prospect", len(has_domain) == 1, str(len(has_domain)))
    check("no-email carrier is a new-build prospect",
          any(r["Business Name"] == "THREE TRANSPORT" for r in no_site))
    check("rebuild row carries a Website for site_age.py",
          has_domain[0]["Website"] == "http://twohaul.com", has_domain[0]["Website"])
    check("new-build rows carry no Website",
          all(r["Website"] == "" for r in no_site))
    check("DOT numbers are unique",
          len({r["DOT Number"] for r in no_site + has_domain}) == 3)

    # The ratio filter must act inside select_prospects, not just standalone.
    utility = [{"dot_number": "9", "legal_name": "OILDALE MUTUAL WATER COMPANY",
                "email_address": "f@gmail.com", "nbr_power_unit": "2",
                "driver_total": "10", "mcs150_date": "01-JUN-26",
                "phy_city": "BAKERSFIELD", "carrier_operation": "A"}]
    kept_none, kept_none2, util_stats = select_prospects(
        utility, active={"9"}, cutoff=cutoff)
    check("non-trucking business filtered out of the run",
          not kept_none and not kept_none2, str(util_stats))
    check("incidental drop counted", util_stats["incidental"] == 1, str(util_stats))
    kept_all, _, loose = select_prospects(
        utility, active={"9"}, cutoff=cutoff, ratio_limit=0)
    check("ratio filter can be turned off", len(kept_all) == 1, str(loose))

    # The optional hard driver ceiling.
    team = [{"dot_number": "8", "legal_name": "TEAM DRIVE INC",
             "email_address": "g@gmail.com", "nbr_power_unit": "2",
             "driver_total": "4", "mcs150_date": "01-JUN-26",
             "phy_city": "FRESNO", "carrier_operation": "A"}]
    kept, _, _ = select_prospects(team, active={"8"}, cutoff=cutoff)
    check("team-driver carrier kept by default", len(kept) == 1)
    kept, _, strict = select_prospects(team, active={"8"}, cutoff=cutoff,
                                       max_drivers=2)
    check("strict driver cap drops it", not kept and strict["too_many_drivers"] == 1,
          str(strict))

    # --- output shape ---------------------------------------------------
    record = build_record(rows[0])
    check("record has every output column",
          set(record) == set(OUTPUT_HEADER),
          str(set(OUTPUT_HEADER) ^ set(record)))
    check("interstate operation decoded",
          record["Carrier Operation"] == "Interstate", record["Carrier Operation"])
    check("intrastate operation decoded",
          build_record(rows[1])["Carrier Operation"] == "Intrastate non-hazmat")
    check("city title-cased", record["City"] == "Fresno", record["City"])

    # site_age.py reads these columns off the rebuild file.
    for column in ("Business Name", "Address", "Phone", "Website", "City", "Category"):
        check(f"site_age.py input column present: {column}", column in OUTPUT_HEADER)

    print()
    if failures:
        print(f"{len(failures)} check(s) FAILED: {', '.join(failures)}")
        sys.exit(1)
    print("All checks passed.")


# ---------------------------------------------------------------------------
# Command line
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(
        description="Find owner-operated trucking companies from the FMCSA "
                    "carrier census. Uses no Google API quota.")
    parser.add_argument("state", nargs="?", default="CA",
                        help="two-letter state code (default CA)")
    parser.add_argument("--city", help="limit to one city, e.g. BAKERSFIELD")
    parser.add_argument("--min-units", type=int, default=DEFAULT_MIN_UNITS,
                        help=f"fewest power units (default {DEFAULT_MIN_UNITS})")
    parser.add_argument("--max-units", type=int, default=DEFAULT_MAX_UNITS,
                        help=f"most power units (default {DEFAULT_MAX_UNITS})")
    parser.add_argument("--months", type=int, default=DEFAULT_MONTHS,
                        help="only carriers whose MCS-150 was filed within this "
                             f"many months (default {DEFAULT_MONTHS}; 0 for no limit)")
    parser.add_argument("--max-drivers-per-unit", type=float,
                        default=DEFAULT_MAX_DRIVERS_PER_UNIT,
                        help="drop carriers with more drivers per truck than "
                             f"this (default {DEFAULT_MAX_DRIVERS_PER_UNIT}; these "
                             "are usually not trucking businesses at all). "
                             "0 to keep everything")
    parser.add_argument("--max-drivers", type=int,
                        help="optional hard ceiling on drivers; --max-drivers 2 "
                             "gives the strictest owner-operator reading")
    parser.add_argument("--no-status-check", action="store_true",
                        help="skip the active-status lookup (faster, but keeps "
                             "carriers the census marks inactive)")
    parser.add_argument("--out-prefix", help="where to write the two CSVs")
    parser.add_argument("--self-test", action="store_true",
                        help="check the logic offline and exit")
    args = parser.parse_args()

    if args.self_test:
        self_test()
        return

    if args.min_units < 1 or args.max_units < args.min_units:
        parser.error("--min-units must be at least 1 and no more than --max-units")

    state = args.state.upper()
    session = requests.Session()

    scope = f"{state}" + (f" / {args.city.upper()}" if args.city else "")
    print(f"FMCSA carrier census — {scope}, "
          f"{args.min_units}-{args.max_units} power units")
    if args.months:
        print(f"Only carriers whose MCS-150 was filed in the last {args.months} months.")
    print()

    active = None
    if not args.no_status_check:
        print("Looking up which carriers are still active ...")
        active = active_dot_numbers(session, state, args.min_units,
                                    args.max_units, args.city)
        print(f"  {len(active)} active carriers in scope")
        if not active:
            print("No active carriers found — stopping before writing empty files.")
            return
        print()

    print("Downloading carrier contact records ...")
    rows = fetch_carriers(session, state, args.min_units, args.max_units, args.city)
    if not rows:
        print("No carrier records returned.")
        return
    print()

    no_site, has_domain, stats = select_prospects(
        rows, active=active, cutoff=cutoff_date(args.months),
        ratio_limit=args.max_drivers_per_unit, max_drivers=args.max_drivers)

    prefix = args.out_prefix or "prospects_trucking_" + safe_filename_part(
        state + ("_" + args.city if args.city else ""))
    kept = stats["no_site"] + stats["has_domain"]

    print(f"Rows downloaded          {stats['raw']}")
    if active is not None:
        print(f"Dropped as inactive      {stats['inactive']}")
    if args.months:
        print(f"Dropped as stale         {stats['stale']}")
    if args.max_drivers_per_unit:
        print(f"Dropped as non-trucking  {stats['incidental']}")
    if args.max_drivers is not None:
        print(f"Dropped over driver cap  {stats['too_many_drivers']}")
    print(f"Dropped as duplicate     {stats['duplicate']}")
    print(f"Prospects kept           {kept}")
    print()
    if kept:
        share = 100 * stats["no_site"] / kept
        print(f"  No business domain (NEW BUILD)   {stats['no_site']:>7}  "
              f"{share:.1f}%")
        print(f"  Owns a domain      (REBUILD)     {stats['has_domain']:>7}  "
              f"{100 - share:.1f}%")
    print()

    if no_site:
        print("Saved to:", write_csv(no_site, f"{prefix}_no_site.csv"))
    if has_domain:
        path = write_csv(has_domain, f"{prefix}_has_domain.csv")
        print("Saved to:", path)
        print(f"  Check how old those sites are:  python3 site_age.py --input {path}")


if __name__ == "__main__":
    main()
