"""Optimize KEK gallery JPEGs and emblem PNG into lightweight WebP files under assets/img/.
Preserves original source files untouched as fallback / archival originals.
"""
import os
from pathlib import Path
from PIL import Image, ImageOps

REPO = Path(r"C:\Users\LENOVO\Documents\kek-ministry")
OUT_DIR = REPO / "assets" / "img"
OUT_DIR.mkdir(parents=True, exist_ok=True)

GALLERY_FILES = [
    "Ezer_4_Israel_Summit.jpg",
    "ikime_1.jpg",
    "ikime_6.jpg",
    "ikime_11.jpg",
    "Lamu_1.jpg",
    "Lamu_4.jpg",
    "Lamu_8.jpg",
    "Mwingi_Women_Prison_3.jpg",
    "Ngomeni_Conference_3.jpg",
    "IMG-20260706-WA0004.jpg",
]

def save_webp_under_budget(img: Image.Image, out_path: Path, max_dim: int, max_kb: int, start_q: int = 80):
    im = ImageOps.exif_transpose(img)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGB")
    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    q = start_q
    while q >= 45:
        im.save(out_path, format="WEBP", quality=q, method=6)
        size_kb = out_path.stat().st_size / 1024
        if size_kb <= max_kb:
            return im.size, size_kb, q
        q -= 6
    return im.size, out_path.stat().st_size / 1024, q

total_before = 0
total_after = 0

for fname in GALLERY_FILES:
    src = REPO / fname
    if not src.exists():
        print(f"SKIP (missing): {fname}")
        continue
    before_kb = src.stat().st_size / 1024
    total_before += before_kb
    out_name = Path(fname).stem + ".webp"
    out_path = OUT_DIR / out_name
    with Image.open(src) as img:
        dims, after_kb, q = save_webp_under_budget(img, out_path, max_dim=1100, max_kb=115, start_q=78)
    total_after += after_kb
    print(f"{fname:28s} {before_kb:8.1f} KB -> assets/img/{out_name:28s} {after_kb:6.1f} KB ({dims[0]}x{dims[1]}, q={q})")

# Emblem PNG -> 256x256 WebP (<=25 KB) for navbar/cards & 512x512 WebP for hero/OG
emblem_src = REPO / "kek-emblem.png"
if emblem_src.exists():
    before_kb = emblem_src.stat().st_size / 1024
    total_before += before_kb
    with Image.open(emblem_src) as img:
        dims256, kb256, q256 = save_webp_under_budget(img.convert("RGBA"), OUT_DIR / "kek-emblem.webp", max_dim=256, max_kb=24, start_q=84)
        total_after += kb256
        print(f"{'kek-emblem.png':28s} {before_kb:8.1f} KB -> assets/img/{'kek-emblem.webp':28s} {kb256:6.1f} KB ({dims256[0]}x{dims256[1]}, q={q256})")

print(f"\nTOTAL: {total_before/1024:.2f} MB -> {total_after/1024:.2f} MB ({100*(1 - total_after/max(total_before,1)):.1f}% reduction)")
