#!/usr/bin/env python3
"""
Arara Passport — Monthly Automated Data Refresh & Integrity Validator
- Fetches live public FX rates (open.er-api.com, no API key required) to refresh data/fx_fallback.json
- Stamps monthly refresh metadata in data/scores/meta.json
- Validates all 13 /data/* shards, 199 territories, 50 core profiles, 50x50 visa matrix, and compliance rules
"""

import datetime
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TODAY = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
NOW_ISO = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def refresh_fx_fallback():
    fx_path = os.path.join(ROOT, "data", "fx_fallback.json")
    with open(fx_path, "r", encoding="utf-8") as f:
        fx_data = json.load(f)

    try:
        req = urllib.request.Request(
            "https://open.er-api.com/v6/latest/USD",
            headers={"User-Agent": "AraraPassport-MonthlyBot/1.0"},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        live_rates = payload.get("rates", {})
        if payload.get("result") == "success" and isinstance(live_rates, dict):
            updated = 0
            for cur in list(fx_data.get("rates", {}).keys()):
                if cur in live_rates and isinstance(live_rates[cur], (int, float)) and live_rates[cur] > 0:
                    fx_data["rates"][cur] = round(float(live_rates[cur]), 4)
                    updated += 1
            fx_data["asOf"] = TODAY
            fx_data["fetchedAt"] = NOW_ISO
            fx_data["source"] = "open.er-api.com (GitHub Actions 月度自动快照 · 参考报价/非实盘)"
            with open(fx_path, "w", encoding="utf-8") as f:
                json.dump(fx_data, f, ensure_ascii=False, indent=2)
                f.write("\n")
            print(f"[FX] Refreshed {updated} currencies as of {TODAY}")
        else:
            print("[FX] Live API returned non-success; keeping existing fallback snapshot.")
    except Exception as exc:
        print(f"[FX] Live fetch skipped ({exc}); keeping existing fallback snapshot.")


def stamp_meta():
    meta_path = os.path.join(ROOT, "data", "scores", "meta.json")
    with open(meta_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
    meta["snapshotDate"] = TODAY
    meta["lastAutoSyncAt"] = NOW_ISO
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"[META] Stamped snapshotDate={TODAY}")


def validate_all():
    errors = []
    shards = [
        "data/countries/index.json",
        "data/countries/profiles.json",
        "data/visas/matrix_core50.json",
        "data/visas/summary_199.json",
        "data/passports/catalog.json",
        "data/residency/programs.json",
        "data/citizenship/rules.json",
        "data/tax/rules.json",
        "data/cities/cities_18.json",
        "data/business/industries.json",
        "data/risk/assessments.json",
        "data/scores/meta.json",
        "data/fx_fallback.json",
    ]
    for rel in shards:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            errors.append(f"Missing shard: {rel}")
        else:
            with open(p, "r", encoding="utf-8") as f:
                json.load(f)

    idx199 = json.load(open(os.path.join(ROOT, "data/countries/index.json"), encoding="utf-8"))
    profiles = json.load(open(os.path.join(ROOT, "data/countries/profiles.json"), encoding="utf-8"))
    visa_core = json.load(open(os.path.join(ROOT, "data/visas/matrix_core50.json"), encoding="utf-8"))
    fx = json.load(open(os.path.join(ROOT, "data/fx_fallback.json"), encoding="utf-8"))

    if len(idx199) != 199:
        errors.append(f"Expected 199 territories, got {len(idx199)}")
    if len(profiles) != 50:
        errors.append(f"Expected 50 core profiles, got {len(profiles)}")

    for code, c in profiles.items():
        m = c["mobility"]
        if m["vf"] + m["voa"] + m["eta"] + m["vr"] != 198:
            errors.append(f"{code} mobility sum != 198")
        if c["economy"]["currency"] not in fx["rates"]:
            errors.append(f"{code} missing FX rate {c['economy']['currency']}")
        for d in profiles:
            st = visa_core["matrix"][code][d]
            if code == d and st != "SELF":
                errors.append(f"visa[{code}][{d}] != SELF")
            elif code != d and st not in ("VF", "VOA", "ETA", "EVISA", "VR"):
                errors.append(f"visa[{code}][{d}] invalid: {st}")

    cn5 = profiles["CN"]["compare5D"]
    cn5_total = sum(cn5[k]["score"] for k in ("fx", "cost", "happiness", "climate", "travel"))
    if cn5_total != 75:
        errors.append(f"CN 5D expected 75, got {cn5_total}")

    for base_dir in ("src", "data"):
        for dirpath, _, files in os.walk(os.path.join(ROOT, base_dir)):
            for fn in files:
                if fn == "countries.schema.json" or not fn.endswith((".js", ".json")):
                    continue
                txt = open(os.path.join(dirpath, fn), encoding="utf-8").read()
                if re.search(r"避税|逃税", txt):
                    errors.append(f"Prohibited tax wording in {fn}")
                if re.search(r"sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,}", txt):
                    errors.append(f"Potential secret in {fn}")

    if errors:
        print("VALIDATION FAILED:", errors, file=sys.stderr)
        sys.exit(1)
    print("[VALIDATE] All 13 shards, 199 territories, 50x50 matrix, CN 5D=75/100, and compliance checks PASSED.")


if __name__ == "__main__":
    refresh_fx_fallback()
    stamp_meta()
    validate_all()
