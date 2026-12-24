#!/usr/bin/env python3
"""The clouds of the coming nights for "Tonight": clouds_build.py <folder>

Takes the low, middle and high clouds of the newest forecast that ECMWF gives away (data.ecmwf.int, CC BY 4.0, commercial use
allowed; every 0.25 degree, every 3 hours, two runs a day, each out about seven and a half hours after its time) and
writes it as squares of 10 x 10 degrees, so that a page takes one small file from the site itself and tells nobody
where the visitor is. web/js/clouds.js reads them. Runs where the site is put together: .github/workflows/pages.yml of
the public repository, to which send-site.yml copies this file. Needs eccodes and numpy. On any doubt it stops and
writes nothing.
A square, <row>-<column>.json (rows from 90 N down, columns from 180 W on): run, t (seconds) and v, a letter for each
time, latitude from the north and longitude from the west, 41 x 41 with both edges: A no clouds, U all covered, 5 % a step.
v is the larger of the low and the middle clouds, h the high ones, thin enough that the Moon and bright stars often
show through them. Against what 14 airports in Turkey saw on the nights of 10 to 24 December 2026, v told clear from
cloudy in 85 hours of 100, the total with the high clouds in 77."""
import datetime as dt, json, pathlib, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import eccodes, numpy as np

BASE = "https://data.ecmwf.int/forecasts"; STEPS = range(6, 73, 3)


def get(url, span=None):
    for wait in (3, 10, None):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": f"bytes={span[0]}-{span[1]}"} if span else {}), timeout=40) as r: return r.read()
        except Exception as e:
            if wait is None or getattr(e, "code", 0) == 404: raise
            time.sleep(wait)


def field(run, step):
    at = f"{BASE}/{run:%Y%m%d}/{run:%H}z/ifs/0p25/oper/{run:%Y%m%d%H}0000-{step}h-oper-fc"
    lines = {o["param"]: o for o in map(json.loads, get(at + ".index").decode().splitlines()) if o["param"] in ("lcc", "mcc", "hcc")}; low, mid, high = (part(at, lines[k], k) for k in ("lcc", "mcc", "hcc"))
    return np.stack([np.clip(np.rint(a * 20), 0, 20).astype(np.uint8) + 65 for a in (np.maximum(low, mid), high)])


def part(at, line, name):
    h = eccodes.codes_new_from_message(get(at + ".grib2", (line["_offset"], line["_offset"] + line["_length"] - 1)))
    say = lambda k: eccodes.codes_get(h, k); first = say("longitudeOfFirstGridPointInDegrees") % 360
    if (say("shortName"), say("Ni"), say("Nj"), say("latitudeOfFirstGridPointInDegrees"), first) != (name, 1440, 721, 90, 180): raise SystemExit("the forecast's grid has changed")
    a = eccodes.codes_get_values(h).reshape(721, 1440); top = {"(0 - 1)": 1, "%": 100}[say("units")]; eccodes.codes_release(h)
    if not (a.min() >= -.01 * top and a.max() <= 1.01 * top and .1 * top < a.mean() < .8 * top): raise SystemExit(f"these are no clouds: {name} {a.min()} {a.mean()} {a.max()}")
    return a / top


def main(out):
    now = dt.datetime.now(dt.timezone.utc); run = now.replace(hour=now.hour // 12 * 12, minute=0, second=0, microsecond=0)
    for _ in range(3):
        try: get(f"{BASE}/{run:%Y%m%d}/{run:%H}z/ifs/0p25/oper/{run:%Y%m%d%H}0000-{STEPS[-1]}h-oper-fc.index"); break
        except Exception: run -= dt.timedelta(hours=12)
    else: raise SystemExit("no forecast to be had")
    with ThreadPoolExecutor(4) as ex: a = np.stack(list(ex.map(lambda s: field(run, s), STEPS)))
    a = np.concatenate([a, a[..., :1]], axis=3); t = [int(run.timestamp()) + s * 3600 for s in STEPS]; out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    for i in range(18):
        for j in range(36): (out / f"{i}-{j}.json").write_text(json.dumps({"run": int(run.timestamp()), "t": t, **{k: a[:, n, i * 40:i * 40 + 41, j * 40:j * 40 + 41].tobytes().decode() for n, k in enumerate("vh")}}, separators=(",", ":")))
    print(f"clouds of the run of {run:%Y-%m-%d %H} UTC, {len(t)} times, {sum(f.stat().st_size for f in out.iterdir()) / 1e6:.1f} MB")


if __name__ == "__main__": main(sys.argv[1])
