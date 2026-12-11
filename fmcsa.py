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
    "DOT Number", "Carrier Operation", "Registered", "Years Registered",
    "Date Registered", "MCS-150 Date", "Category",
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


def parse_census_date(value, today=None):
    """Parse the census date format 'DD-MON-YY' (e.g. 12-FEB-26) to a date.

    Used for both date fields the census publishes — add_date and
    mcs150_date. Both are stored as TEXT, not dates, so they cannot be
    compared in SoQL: a string comparison on '12-FEB-26' is meaningless, and
    sorting that text puts 2002 above 2026. Parsing happens here instead.

    The two-digit year needs a century, and carrier registrations run back to
    the 1970s: '74' is 1974, not 2074. Anything that would land in the future
    is therefore read as 19xx, since no carrier can have registered or filed
    after today.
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
        full_year = 2000 + int(year)
    except ValueError:
        return None
    # One year of slack, so a date keyed slightly ahead is not thrown back a
    # century. Beyond that, a "future" year is really a last-century one.
    ceiling = (today or dt.date.today()).year + 1
    if full_year > ceiling:
        full_year -= 100
    try:
        return dt.date(full_year, MONTHS[mon], int(day))
    except ValueError:
        return None


def iso_date(value):
    """The census date as YYYY-MM-DD, which sorts correctly in a spreadsheet."""
    parsed = parse_census_date(value)
    return parsed.isoformat() if parsed else ""


def years_registered(value, today=None):
    """Whole years since the carrier registered, or '' if unknown."""
    parsed = parse_census_date(value)
    if not parsed:
        return ""
    today = today or dt.date.today()
    years = today.year - parsed.year - ((today.month, today.day) < (parsed.month, parsed.day))
    return str(max(0, years))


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


STATUS_BATCH = 300  # DOT numbers per targeted status lookup
# Above this many carriers, asking the census about each DOT number costs more
# requests than filtering the whole census server-side and paging it. At 300 per
# batch, 1200 carriers is four requests either way; past that the bulk query wins
# (19,000 carriers is 64 targeted requests against 3 bulk pages).
BULK_STATUS_THRESHOLD = 1200
MAX_YEAR_SPAN = 12  # beyond this, filter years in Python instead of the query


def year_clause(added_from, added_to):
    """A SoQL clause matching add_date against a span of years, or ''.

    add_date is text in DD-MON-YY form, so a date range cannot be expressed.
    But the last two characters ARE the year, so each year can be matched with
    a LIKE. Doing this server-side keeps a city's download to the carriers we
    actually want instead of all of them.
    """
    if added_from is None or added_to is None:
        return ""
    if added_to < added_from or (added_to - added_from + 1) > MAX_YEAR_SPAN:
        return ""
    likes = [f"add_date like '%-{year % 100:02d}'"
             for year in range(added_from, added_to + 1)]
    return "(" + " OR ".join(likes) + ")"


def build_where(state, min_units, max_units, city, units_field,
                added_from=None, added_to=None):
    """Compose the SoQL filter. Numeric fields are text, so cast them."""
    clauses = [f"phy_state='{state.upper()}'"]
    # ::number is required or Socrata rejects the comparison as a type mismatch.
    clauses.append(f"{units_field}::number between {min_units} and {max_units}")
    if city:
        clauses.append(f"upper(phy_city)='{city.upper()}'")
    years = year_clause(added_from, added_to)
    if years:
        clauses.append(years)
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
    filed = parse_census_date(row.get("mcs150_date"))
    return filed is not None and filed >= cutoff


def registered_in_range(row, first_year, last_year):
    """True if the carrier first registered with FMCSA within these years.

    add_date is when the carrier entered the federal register, which is the
    closest thing the data has to "when the business started". It is NOT the
    same as mcs150_date: a carrier registered in 2002 can have filed its
    MCS-150 last year, and a brand-new carrier may not have filed at all yet.
    """
    if first_year is None and last_year is None:
        return True
    added = parse_census_date(row.get("add_date"))
    if added is None:
        return False
    if first_year is not None and added.year < first_year:
        return False
    if last_year is not None and added.year > last_year:
        return False
    return True


def has_phone(row):
    """True if a contact number is published for this carrier."""
    return bool(tidy(row.get("telephone")))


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

    Returns (rows, complete). Whatever was collected before a failure is kept
    and returned, matching fetch_places() in places_search.py; `complete` is
    False when a page failed, so a caller can tell an empty answer apart from
    an answer it never got.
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
            return rows, False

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
            return rows, False

        if not response.ok:
            # Socrata reports errors as {"message": ..., "errorCode": ...}
            try:
                message = response.json().get("message", response.text)
            except ValueError:
                message = response.text
            print(f"  FMCSA data error (HTTP {response.status_code}): {message}")
            return rows, False

        try:
            batch = response.json()
        except ValueError:
            print("  Could not read the response as JSON.")
            return rows, False

        if not isinstance(batch, list):
            print(f"  Unexpected response: {str(batch)[:200]}")
            return rows, False

        rows.extend(batch)
        print(f"  {label}page {page + 1}: {len(batch)} rows "
              f"({len(rows)} so far)")

        if len(batch) < PAGE_SIZE:
            return rows, True  # last page, nothing went wrong

        page += 1
        attempt = 0  # a good page clears the retry budget

    return rows, True


def active_subset(session, dot_numbers):
    """Which of these DOT numbers the census marks active (status_code 'A').

    Asks about exactly the carriers we already hold, in batches, rather than
    paging the whole city's census. For a narrow slice that is one small
    request instead of tens of thousands of rows.

    Returns None if the lookup could not be completed, so the caller can tell
    "nothing is active" apart from "we could not find out" — treating the
    second as the first would silently discard every prospect.
    """
    wanted = sorted(d for d in dot_numbers if d)
    if not wanted:
        return None

    active = set()
    for start in range(0, len(wanted), STATUS_BATCH):
        batch = wanted[start:start + STATUS_BATCH]
        quoted = ",".join(f"'{d}'" for d in batch)
        where = f"dot_number in ({quoted}) AND status_code='A'"
        rows, complete = fetch_rows(session, CENSUS_DATASET, "dot_number",
                                    where, label="status ")
        if not complete:
            # One missing batch makes the whole set unusable as a filter: the
            # carriers we never asked about would look inactive and be
            # dropped. Report "unknown" rather than a partial answer.
            return None
        active |= {tidy(r.get("dot_number")) for r in rows}

    return active


def active_in_scope(session, state, min_units, max_units, city,
                    added_from=None, added_to=None):
    """Active DOT numbers for a whole scope, filtered census-side.

    The counterpart to active_subset(): instead of naming each carrier, this
    asks the census the same question the carrier query asked and pages the
    answer. Cheap for a broad scope, wasteful for a narrow one.

    Returns None if the lookup could not be completed, same contract as
    active_subset().
    """
    where = build_where(state, min_units, max_units, city, "power_units",
                        added_from, added_to)
    where += " AND status_code='A'"
    rows, complete = fetch_rows(session, CENSUS_DATASET, "dot_number", where,
                                label="status ")
    if not complete:
        # A partial active-set is worse than none: absence from it is read as
        # "inactive", so every carrier on a page we never fetched would be
        # silently dropped as dead. Only a complete answer can be a filter.
        return None
    return {tidy(r.get("dot_number")) for r in rows if r.get("dot_number")}


def use_bulk_status(carrier_count):
    """Whether a scope is broad enough that the bulk census query is cheaper."""
    return carrier_count > BULK_STATUS_THRESHOLD


def lookup_active(session, rows, state, args):
    """Find which carriers are active, by whichever strategy fits the scope."""
    if use_bulk_status(len(rows)):
        print(f"  {len(rows)} carriers — filtering the census server-side")
        return active_in_scope(session, state, args.min_units, args.max_units,
                               args.city, args.added_from, args.added_to)
    print(f"  {len(rows)} carriers — asking about each one")
    return active_subset(session, {tidy(r.get("dot_number")) for r in rows})


def fetch_carriers(session, state, min_units, max_units, city,
                   added_from=None, added_to=None):
    """Carrier contact rows (name, address, phone, email, fleet size)."""
    select = ",".join([
        "dot_number", "legal_name", "dba_name", "phy_street", "phy_city",
        "phy_state", "phy_zip", "telephone", "email_address",
        "nbr_power_unit", "driver_total", "carrier_operation", "mcs150_date",
        "add_date",
    ])
    where = build_where(state, min_units, max_units, city, "nbr_power_unit",
                        added_from, added_to)
    rows, _ = fetch_rows(session, SMS_DATASET, select, where, label="carrier ")
    return rows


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
        "Registered": iso_date(row.get("add_date")),
        "Years Registered": years_registered(row.get("add_date")),
        "Date Registered": tidy(row.get("add_date")),
        "MCS-150 Date": tidy(row.get("mcs150_date")),
        "Category": "owner-operator trucking",
    }


def select_prospects(rows, active=None, cutoff=None,
                     ratio_limit=DEFAULT_MAX_DRIVERS_PER_UNIT,
                     max_drivers=None, added_from=None, added_to=None,
                     require_phone=False):
    """Filter, de-duplicate and split rows into new-build and rebuild lists.

    `active` is a set of DOT numbers known to be active, or None to skip the
    status check. `cutoff` is the earliest acceptable MCS-150 date.
    `ratio_limit` drops carriers whose trucks look incidental to another
    business. `max_drivers` is an optional hard ceiling for callers who want
    the strictest owner-operator reading.
    """
    stats = {"raw": len(rows), "inactive": 0, "stale": 0, "duplicate": 0,
             "incidental": 0, "too_many_drivers": 0, "wrong_vintage": 0,
             "no_phone": 0}
    seen = set()
    no_site, has_domain = [], []

    for row in rows:
        dot = tidy(row.get("dot_number"))
        if active is not None and dot not in active:
            stats["inactive"] += 1
            continue
        if not registered_in_range(row, added_from, added_to):
            stats["wrong_vintage"] += 1
            continue
        if not recent_enough(row, cutoff):
            stats["stale"] += 1
            continue
        if require_phone and not has_phone(row):
            stats["no_phone"] += 1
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


def newest_first(records):
    """Sort by registration date, most recently registered first.

    A carrier that has traded for twenty years without a website has spent
    twenty years deciding it does not need one; a carrier that registered
    last year and already runs several trucks is still building. Recency is
    the more useful calling order, so it is the default.

    Rows with no usable registration date sort last rather than first.
    """
    return sorted(records,
                  key=lambda r: (r.get("Registered") or "", r.get("Business Name", "")),
                  reverse=True)


def write_csv(records, path):
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=OUTPUT_HEADER)
        writer.writeheader()
        for record in newest_first(records):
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
    check("census date parsed", parse_census_date("12-FEB-26") == dt.date(2026, 2, 12))
    check("another census date parsed",
          parse_census_date("30-MAY-24") == dt.date(2024, 5, 30))
    check("lowercase month parsed", parse_census_date("01-jan-25") == dt.date(2025, 1, 1))
    check("blank date is None", parse_census_date("") is None)
    check("garbage date is None", parse_census_date("2024-05-30") is None)
    check("impossible date is None", parse_census_date("31-FEB-24") is None)

    # Two-digit years need a century. Carrier registrations run back to the
    # 1970s, so a year that would land in the future is last century's.
    # Getting this wrong made 1974 registrations sort as 2074 — i.e. the
    # oldest carriers appeared as the newest.
    ref = dt.date(2026, 12, 11)
    check("a 1974 registration is not read as 2074",
          parse_census_date("01-JUN-74", ref) == dt.date(1974, 6, 1),
          str(parse_census_date("01-JUN-74", ref)))
    check("a 1999 registration is not read as 2099",
          parse_census_date("15-MAR-99", ref) == dt.date(1999, 3, 15),
          str(parse_census_date("15-MAR-99", ref)))
    check("this year still reads as this century",
          parse_census_date("12-FEB-26", ref) == dt.date(2026, 2, 12))
    check("next year is allowed as slack, not thrown back a century",
          parse_census_date("12-FEB-27", ref) == dt.date(2027, 2, 12))
    check("two years ahead is read as last century",
          parse_census_date("12-FEB-28", ref) == dt.date(1928, 2, 12),
          str(parse_census_date("12-FEB-28", ref)))
    check("2000 reads as 2000", parse_census_date("01-JAN-00", ref)
          == dt.date(2000, 1, 1))

    # The spreadsheet-sortable column and the age in years.
    check("ISO date is emitted for sorting", iso_date("01-JUN-74") == "1974-06-01")
    check("ISO date of a recent year", iso_date("12-FEB-26") == "2026-02-12")
    check("ISO date of junk is blank", iso_date("not a date") == "")
    check("years registered counts whole years",
          years_registered("12-FEB-26", ref) == "0", years_registered("12-FEB-26", ref))
    check("years registered for a 1974 carrier",
          years_registered("01-JUN-74", ref) == "52", years_registered("01-JUN-74", ref))
    check("years registered before the anniversary rounds down",
          years_registered("31-DEC-25", ref) == "0", years_registered("31-DEC-25", ref))
    check("years registered of junk is blank", years_registered("junk", ref) == "")

    # Newest-first ordering, with undated rows last.
    ordered = newest_first([
        {"Registered": "2002-01-10", "Business Name": "OLD"},
        {"Registered": "2026-06-22", "Business Name": "NEW"},
        {"Registered": "", "Business Name": "UNKNOWN"},
        {"Registered": "1974-06-01", "Business Name": "ANCIENT"},
    ])
    check("newest registration sorts first",
          ordered[0]["Business Name"] == "NEW", ordered[0]["Business Name"])
    check("oldest registration sorts above only the undated",
          ordered[2]["Business Name"] == "ANCIENT", ordered[2]["Business Name"])
    check("rows with no date sort last",
          ordered[-1]["Business Name"] == "UNKNOWN", ordered[-1]["Business Name"])
    check("text sort would have been wrong, ISO sort is right",
          [r["Business Name"] for r in ordered] == ["NEW", "OLD", "ANCIENT", "UNKNOWN"],
          str([r["Business Name"] for r in ordered]))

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

    # --- which status-lookup strategy fits the scope --------------------
    check("a narrow slice asks about each carrier",
          not use_bulk_status(1053))
    check("one batch stays targeted", not use_bulk_status(300))
    check("a statewide pull filters the census instead",
          use_bulk_status(19075))
    check("the threshold itself stays targeted",
          not use_bulk_status(BULK_STATUS_THRESHOLD))
    check("one carrier over the threshold switches to bulk",
          use_bulk_status(BULK_STATUS_THRESHOLD + 1))

    bulk_where = build_where("CA", 4, 10, None, "power_units") + " AND status_code='A'"
    check("bulk lookup filters to active only",
          "status_code='A'" in bulk_where, bulk_where)
    check("bulk lookup casts the census unit field",
          "power_units::number between 4 and 10" in bulk_where, bulk_where)
    check("bulk lookup is scoped to the state",
          "phy_state='CA'" in bulk_where, bulk_where)
    check("bulk lookup uses the census field name, not the contact one",
          "nbr_power_unit" not in bulk_where, bulk_where)

    # --- registration date (add_date) vs filing date (mcs150_date) ------
    # These two are easy to confuse and mean opposite things for targeting.
    veteran = {"add_date": "10-JAN-02", "mcs150_date": "21-JUN-25"}
    brand_new = {"add_date": "22-JUN-26", "mcs150_date": ""}
    check("a 2002 carrier that filed recently is NOT newly registered",
          not registered_in_range(veteran, 2025, 2026))
    check("a 2026 carrier with no filing yet IS newly registered",
          registered_in_range(brand_new, 2025, 2026))
    check("2025 registration is in a 2025-2026 range",
          registered_in_range({"add_date": "03-MAR-25"}, 2025, 2026))
    check("2024 registration is outside a 2025-2026 range",
          not registered_in_range({"add_date": "03-MAR-24"}, 2025, 2026))
    check("2027 registration is outside a 2025-2026 range",
          not registered_in_range({"add_date": "03-MAR-27"}, 2025, 2026))
    check("open-ended lower bound works",
          registered_in_range({"add_date": "03-MAR-26"}, 2025, None))
    check("unparseable registration date is excluded when a range is set",
          not registered_in_range({"add_date": ""}, 2025, 2026))
    check("no range keeps everything",
          registered_in_range({"add_date": ""}, None, None))

    # --- pushing the year filter into the query -------------------------
    check("two-year clause built",
          year_clause(2025, 2026)
          == "(add_date like '%-25' OR add_date like '%-26')",
          year_clause(2025, 2026))
    check("single-year clause built",
          year_clause(2026, 2026) == "(add_date like '%-26')",
          year_clause(2026, 2026))
    check("year under 2010 keeps its leading zero",
          year_clause(2009, 2009) == "(add_date like '%-09')",
          year_clause(2009, 2009))
    check("open-ended range is not pushed to the query",
          year_clause(2025, None) == "")
    check("absurd span is not pushed to the query",
          year_clause(1950, 2026) == "")
    check("reversed range is not pushed to the query",
          year_clause(2026, 2025) == "")
    where_y = build_where("CA", 1, 3, "LOS ANGELES", "nbr_power_unit", 2025, 2026)
    check("year clause lands in the full filter",
          "add_date like '%-25'" in where_y, where_y)
    check("year clause is ANDed with the rest",
          where_y.count(" AND ") == 3, where_y)

    # --- phone requirement ----------------------------------------------
    check("phone present detected", has_phone({"telephone": "(213) 555-0100"}))
    check("blank phone detected", not has_phone({"telephone": ""}))
    check("missing phone key detected", not has_phone({}))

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

    # Registration-year and phone filters acting inside select_prospects.
    vintage_rows = [
        {"dot_number": "20", "legal_name": "OLD TIMER INC", "email_address": "",
         "nbr_power_unit": "1", "driver_total": "1", "add_date": "10-JAN-02",
         "mcs150_date": "21-JUN-25", "telephone": "(213) 555-0001",
         "phy_city": "LOS ANGELES", "carrier_operation": "A"},
        {"dot_number": "21", "legal_name": "LUV1 TRANSPORT LLC", "email_address": "",
         "nbr_power_unit": "1", "driver_total": "1", "add_date": "22-JUN-26",
         "mcs150_date": "", "telephone": "(213) 555-0002",
         "phy_city": "LOS ANGELES", "carrier_operation": "A"},
        {"dot_number": "22", "legal_name": "NO PHONE LLC", "email_address": "",
         "nbr_power_unit": "1", "driver_total": "1", "add_date": "05-FEB-25",
         "mcs150_date": "", "telephone": "",
         "phy_city": "LOS ANGELES", "carrier_operation": "A"},
    ]
    # months=0 -> no MCS-150 recency filter, so new carriers that have never
    # filed are not thrown away.
    got, _, vstats = select_prospects(
        vintage_rows, active={"20", "21", "22"}, cutoff=None,
        added_from=2025, added_to=2026, require_phone=True)
    names = {r["Business Name"] for r in got}
    check("veteran carrier excluded by registration year",
          "OLD TIMER INC" not in names, str(names))
    check("newly registered carrier with no filing is kept",
          "LUV1 TRANSPORT LLC" in names, str(names))
    check("carrier with no phone excluded when phone required",
          "NO PHONE LLC" not in names, str(names))
    check("wrong-vintage drop counted", vstats["wrong_vintage"] == 1, str(vstats))
    check("no-phone drop counted", vstats["no_phone"] == 1, str(vstats))
    check("registration date appears in the output",
          got[0]["Date Registered"] == "22-JUN-26", got[0]["Date Registered"])

    # A status lookup that could not complete must report "I don't know"
    # (None), never "nothing is active" (an empty set). Confusing the two
    # would discard every prospect and write an empty file, which is the
    # worst possible failure here: it looks like a clean run.
    global fetch_rows
    real_fetch_rows = fetch_rows
    try:
        fetch_rows = lambda *a, **k: ([], False)          # total failure
        check("failed bulk lookup says 'unknown', not 'none active'",
              active_in_scope(None, "CA", 4, 10, None) is None)
        check("failed targeted lookup says 'unknown', not 'none active'",
              active_subset(None, {"1", "2"}) is None)

        fetch_rows = lambda *a, **k: ([], True)           # genuinely empty
        check("successful but empty bulk lookup is an empty set, not None",
              active_in_scope(None, "CA", 4, 10, None) == set())
        check("successful but empty targeted lookup is an empty set, not None",
              active_subset(None, {"1"}) == set())

        # A partial answer must not be used as a filter — the carriers we
        # never saw would be dropped as inactive.
        fetch_rows = lambda *a, **k: ([{"dot_number": "1"}], False)
        check("partial bulk lookup is rejected, not used",
              active_in_scope(None, "CA", 4, 10, None) is None)

        calls = {"n": 0}

        def flaky(*a, **k):
            calls["n"] += 1
            return ([{"dot_number": "1"}], calls["n"] == 1)  # 2nd batch fails

        fetch_rows = flaky
        many = {str(i) for i in range(STATUS_BATCH + 10)}
        check("one failed batch rejects the whole targeted lookup",
              active_subset(None, many) is None, f"after {calls['n']} calls")
    finally:
        fetch_rows = real_fetch_rows
    check("fetch_rows restored after the stub", fetch_rows is real_fetch_rows)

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
    parser.add_argument("--added-from", type=int, metavar="YEAR",
                        help="only carriers first registered with FMCSA in or "
                             "after this year (uses add_date, i.e. when the "
                             "business started — not the MCS-150 filing date)")
    parser.add_argument("--added-to", type=int, metavar="YEAR",
                        help="only carriers first registered in or before this year")
    parser.add_argument("--require-phone", action="store_true",
                        help="drop carriers with no published phone number")
    parser.add_argument("--single-file", action="store_true",
                        help="write one combined list instead of splitting it "
                             "into new-build and rebuild files")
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

    # Carriers first: the status lookup then only has to ask about the ones
    # we actually hold, instead of paging the whole city's census.
    print("Downloading carrier contact records ...")
    rows = fetch_carriers(session, state, args.min_units, args.max_units,
                          args.city, args.added_from, args.added_to)
    if not rows:
        print("No carrier records returned.")
        return
    print()

    active = None
    if not args.no_status_check:
        print("Checking which of those are still active ...")
        active = lookup_active(session, rows, state, args)
        if active is None:
            # Could not find out. Keep the prospects rather than discard them
            # all, and say so plainly so the list is not trusted too far.
            print("  Could not reach the status dataset — keeping all carriers.")
            print("  Some may since have gone inactive; re-run to verify.")
        else:
            # Count our own rows against the set, not the set itself: the
            # census covers carriers the contact dataset does not, so its
            # size can exceed the number of rows we are filtering.
            matched = sum(1 for r in rows if tidy(r.get("dot_number")) in active)
            print(f"  {matched} of {len(rows)} are active")
        print()

    no_site, has_domain, stats = select_prospects(
        rows, active=active, cutoff=cutoff_date(args.months),
        ratio_limit=args.max_drivers_per_unit, max_drivers=args.max_drivers,
        added_from=args.added_from, added_to=args.added_to,
        require_phone=args.require_phone)

    prefix = args.out_prefix or "prospects_trucking_" + safe_filename_part(
        state + ("_" + args.city if args.city else ""))
    kept = stats["no_site"] + stats["has_domain"]

    print(f"Rows downloaded          {stats['raw']}")
    if active is not None:
        print(f"Dropped as inactive      {stats['inactive']}")
    if args.added_from or args.added_to:
        print(f"Dropped, registered outside the years  {stats['wrong_vintage']}")
    if args.months:
        print(f"Dropped as stale         {stats['stale']}")
    if args.require_phone:
        print(f"Dropped, no phone        {stats['no_phone']}")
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

    if args.single_file:
        # One list, email or not. The Email Type column still shows which is
        # which, so the split is not lost — just not separated into files.
        combined = no_site + has_domain   # write_csv sorts newest-first
        if combined:
            print("Saved to:", write_csv(combined, f"{prefix}.csv"))
        return

    if no_site:
        print("Saved to:", write_csv(no_site, f"{prefix}_no_site.csv"))
    if has_domain:
        path = write_csv(has_domain, f"{prefix}_has_domain.csv")
        print("Saved to:", path)
        print(f"  Check how old those sites are:  python3 site_age.py --input {path}")


if __name__ == "__main__":
    main()
