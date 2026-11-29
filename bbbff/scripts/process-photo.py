#!/usr/bin/env python3
"""Turn an approved original photograph into the site's delivery files.

Originals stay in source-assets/originals/ (never published). Output goes to assets/photos/.

Hero slot (home or inner page):
  python3 scripts/process-photo.py hero --id home-1 --src source-assets/originals/edwin-award.jpg \
      --focal 0.62,0.38 [--mobile-src source-assets/originals/edwin-award-portrait.jpg] [--mobile-focal 0.5,0.3]

Album photograph (full composition kept for the viewer, square thumbnail cropped at the focal point):
  python3 scripts/process-photo.py album --id p2026-01 --src source-assets/originals/stage-01.jpg --focal 0.5,0.4

Focal point: x,y from 0 to 1 (0,0 = top left). Faces, poses and trophies should sit around this point.
The script prints the JSON fields to paste into content/media.json. Requires Pillow with AVIF support (Pillow 11+).
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageOps, features

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {
    "home": {"d": (1920, 1080), "m": (1080, 1920)},
    "inner": {"d": (1920, 960), "m": (1080, 1350)},
}


def crop_to(img, size, focal):
    """Crop img to the aspect ratio of size around the focal point, then resize."""
    tw, th = size
    w, h = img.size
    target = tw / th
    if w / h > target:
        cw, ch = round(h * target), h
    else:
        cw, ch = w, round(w / target)
    fx, fy = focal
    left = min(max(round(fx * w - cw / 2), 0), w - cw)
    top = min(max(round(fy * h - ch / 2), 0), h - ch)
    out = img.crop((left, top, left + cw, top + ch))
    if cw < tw:
        print(f"  warning: source is only {cw}px wide for a {tw}px slot; it will be upscaled", file=sys.stderr)
    return out.resize((tw, th), Image.LANCZOS)


def save_all(img, out_dir, stem):
    paths = {}
    rgb = img.convert("RGB")
    if features.check("avif"):
        p = os.path.join(out_dir, stem + ".avif")
        rgb.save(p, quality=55, speed=6)
        paths["avif"] = p
    p = os.path.join(out_dir, stem + ".webp")
    rgb.save(p, quality=78, method=6)
    paths["webp"] = p
    p = os.path.join(out_dir, stem + ".jpg")
    rgb.save(p, quality=82, optimize=True, progressive=True)
    paths["jpg"] = p
    return paths


def web(p):
    return "/" + os.path.relpath(p, ROOT).replace(os.sep, "/")


def load(path):
    img = Image.open(path)
    return ImageOps.exif_transpose(img)


def parse_focal(s):
    x, y = (float(v) for v in s.split(","))
    return (min(max(x, 0), 1), min(max(y, 0), 1))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mode", choices=["hero", "album"])
    ap.add_argument("--id", required=True)
    ap.add_argument("--src", required=True)
    ap.add_argument("--focal", default="0.5,0.5")
    ap.add_argument("--mobile-src")
    ap.add_argument("--mobile-focal")
    ap.add_argument("--kind", choices=["home", "inner"], help="hero size set; defaults to home for home-* ids")
    ap.add_argument("--out", default=os.path.join(ROOT, "assets", "photos"))
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    img = load(a.src)
    focal = parse_focal(a.focal)
    fields = {}

    if a.mode == "hero":
        kind = a.kind or ("home" if a.id.startswith("home-") else "inner")
        d = save_all(crop_to(img, SIZES[kind]["d"], focal), a.out, f"{a.id}-d")
        mimg = load(a.mobile_src) if a.mobile_src else img
        mfocal = parse_focal(a.mobile_focal) if a.mobile_focal else focal
        m = save_all(crop_to(mimg, SIZES[kind]["m"], mfocal), a.out, f"{a.id}-m")
        share = crop_to(img, (1200, 630), focal).convert("RGB")
        sp = os.path.join(a.out, f"{a.id}-share.jpg")
        share.save(sp, quality=82, optimize=True)
        thumb = crop_to(img, (640, 360), focal).convert("RGB")
        tp = os.path.join(a.out, f"{a.id}-thumb.webp")
        thumb.save(tp, quality=75)
        fields = {
            "status": "approved",
            "desktop": web(d["jpg"]),
            "mobile": web(m["jpg"]),
            "webp": {"desktop": web(d["webp"]), "mobile": web(m["webp"])},
            "share": web(sp),
            "thumb": web(tp),
            "focal": f"{round(focal[0] * 100)}% {round(focal[1] * 100)}%",
            "focalMobile": f"{round(mfocal[0] * 100)}% {round(mfocal[1] * 100)}%",
            "original": os.path.relpath(a.src, ROOT),
            "alt": "DESCRIBE WHO AND WHAT IS PICTURED",
            "credit": "PHOTOGRAPHER NAME",
            "usage": "Approved for web use by ...",
        }
        if "avif" in d:
            fields["avif"] = {"desktop": web(d["avif"]), "mobile": web(m["avif"])}
        if not a.mobile_src:
            print("  note: no --mobile-src given; the portrait crop was cut from the same frame. Prefer a separate portrait composition.", file=sys.stderr)
    else:
        disp = img.copy()
        disp.thumbnail((2000, 2000), Image.LANCZOS)
        dp = os.path.join(a.out, f"{a.id}.jpg")
        disp.convert("RGB").save(dp, quality=84, optimize=True, progressive=True)
        th = crop_to(img, (600, 600), focal).convert("RGB")
        tp = os.path.join(a.out, f"{a.id}-thumb.webp")
        th.save(tp, quality=75)
        fields = {
            "status": "approved",
            "display": web(dp),
            "thumb": web(tp),
            "original": os.path.relpath(a.src, ROOT),
            "alt": "DESCRIBE WHO AND WHAT IS PICTURED",
            "caption": "Competition, division, athletes left to right, year",
            "credit": "PHOTOGRAPHER NAME",
        }
    print(json.dumps(fields, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
