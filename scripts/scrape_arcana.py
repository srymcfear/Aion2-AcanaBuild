"""Async scraper for AION 2 Arcana cards, images, and per-class skill pools from metabot.gg."""

from __future__ import annotations

import asyncio
import json
import re
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

import httpx
from bs4 import BeautifulSoup, Tag

BASE_URL = "https://metabot.gg"
ARCANA_URL = f"{BASE_URL}/en/aion-2/arcana"

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
IMAGES_DIR = PROJECT_ROOT / "assets" / "images" / "arcana"

ARCANA_SLOTS = ("bell", "chalice", "compass", "mirror", "parchment", "scales")

HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def _clean(text: str | None) -> str | None:
    if not text:
        return None
    cleaned = re.sub(r"\s+", " ", text).strip()
    return None if cleaned in ("", "—", "-") else cleaned


def _extract_img(img_tag: Tag | None) -> tuple[str | None, str | None]:
    if not img_tag:
        return None, None
    src = str(img_tag.get("src") or "")
    if src.startswith("/api/image"):
        qs = parse_qs(urlparse(src).query)
        raw_url = qs.get("src", [None])[0]
        direct_url = unquote(raw_url) if raw_url else None
    elif src.startswith("http"):
        direct_url = src
    elif src.startswith("/"):
        direct_url = f"{BASE_URL}{src}"
    else:
        direct_url = None

    if not direct_url:
        return None, None
    icon_id = Path(urlparse(direct_url).path).stem or None
    return icon_id, direct_url


def _load_class_skill_sets() -> dict[str, set[str]]:
    class_skills: dict[str, set[str]] = {}
    for path in sorted(DATA_DIR.glob("*.json")):
        if path.name in ("classes.json", "arcana.json"):
            continue
        payload = json.loads(path.read_text(encoding="utf-8"))
        slugs = {
            s["slug"]
            for cat in ("active", "passive", "stigma")
            for s in payload.get("skills", {}).get(cat, [])
        }
        class_skills[payload["class"]] = slugs
    return class_skills


def parse_arcana_html(html: str) -> dict[str, Any]:
    soup = BeautifulSoup(html, "lxml")
    class_skill_sets = _load_class_skill_sets()

    cards_by_slot: dict[str, list[dict[str, Any]]] = {slot: [] for slot in ARCANA_SLOTS}
    for slot in ARCANA_SLOTS:
        h2 = soup.find("h2", string=re.compile(rf"^{slot}\s+list$", re.IGNORECASE))
        if not h2:
            continue
        table = h2.find_next("table")
        if not table:
            continue
        headers = [
            (_clean(th.get_text(" ", strip=True)) or "").lower()
            for th in table.select("thead th")
        ]
        tbody = table.find("tbody") or table
        for tr in tbody.find_all("tr"):
            cells = tr.find_all(["th", "td"], recursive=False)
            if not cells:
                continue
            row_map = {
                headers[i]: _clean(cells[i].get_text(" ", strip=True))
                for i in range(min(len(headers), len(cells)))
            }
            name = row_map.get("name")
            if not name:
                continue
            icon_id, img_url = _extract_img(tr.find("img"))
            grade = row_map.get("grade") or "Common"
            item_level_str = row_map.get("item level")
            item_level = int(item_level_str) if item_level_str and item_level_str.isdigit() else None
            skill_opts_str = row_map.get("skill options")
            skill_options = (
                int(skill_opts_str) if skill_opts_str and skill_opts_str.isdigit() else 0
            )
            card_id = f"{slot}-{re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')}-{grade.lower()}"

            cards_by_slot[slot].append(
                {
                    "id": card_id,
                    "slot": slot,
                    "name": name,
                    "grade": grade,
                    "item_level": item_level,
                    "main_stats": row_map.get("main stats"),
                    "set": row_map.get("set"),
                    "skill_options": skill_options,
                    "image": {
                        "id": icon_id,
                        "url": img_url,
                        "local_path": (
                            f"assets/images/arcana/{icon_id}.webp" if icon_id else None
                        ),
                    },
                }
            )

    # Parse Arcana skill effects by class
    skill_pools_by_class: dict[str, dict[str, list[str]]] = {}
    h2_eff = soup.find("h2", string=re.compile(r"Arcana skill effects by class", re.IGNORECASE))
    if h2_eff:
        sec = h2_eff.find_parent("section") or h2_eff.parent
        for tbl in sec.find_all("table"):
            slot_map: dict[str, list[str]] = {}
            all_table_slugs: set[str] = set()
            tbody = tbl.find("tbody") or tbl
            for tr in tbody.find_all("tr"):
                cells = tr.find_all(["th", "td"], recursive=False)
                if len(cells) < 2:
                    continue
                slot_label = (_clean(cells[0].get_text(" ", strip=True)) or "").lower()
                slot_key = next((s for s in ARCANA_SLOTS if s in slot_label), None)
                if not slot_key:
                    continue
                slugs = [
                    str(a["href"]).rstrip("/").split("/")[-1]
                    for a in cells[1].find_all("a", href=True)
                    if "/skills/" in str(a["href"])
                ]
                slot_map[slot_key] = slugs
                all_table_slugs.update(slugs)

            if not all_table_slugs:
                continue

            # Match best class by slug overlap
            best_class = max(
                class_skill_sets.keys(),
                key=lambda cls: len(all_table_slugs & class_skill_sets[cls]),
            )
            skill_pools_by_class[best_class] = slot_map

    return {
        "source": ARCANA_URL,
        "slots": list(ARCANA_SLOTS),
        "total_cards": sum(len(v) for v in cards_by_slot.values()),
        "cards_by_slot": cards_by_slot,
        "skill_pools_by_class": skill_pools_by_class,
    }


async def download_icon(
    client: httpx.AsyncClient,
    url: str,
    dest: Path,
    sem: asyncio.Semaphore,
) -> None:
    if dest.exists() and dest.stat().st_size > 0:
        return
    async with sem:
        resp = await client.get(url, timeout=20.0)
        resp.raise_for_status()
        dest.write_bytes(resp.content)


async def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True) as client:
        print(f"Fetching Arcana page: {ARCANA_URL}")
        resp = await client.get(ARCANA_URL, timeout=25.0)
        resp.raise_for_status()
        arcana_data = parse_arcana_html(resp.text)

        unique_images: dict[str, str] = {}
        for cards in arcana_data["cards_by_slot"].values():
            for card in cards:
                img = card["image"]
                if img["id"] and img["url"]:
                    unique_images[img["id"]] = img["url"]

        print(
            f"Parsed {arcana_data['total_cards']} Arcana cards, "
            f"{len(unique_images)} unique icons, "
            f"{len(arcana_data['skill_pools_by_class'])} class skill pools. Downloading icons..."
        )
        sem = asyncio.Semaphore(10)
        await asyncio.gather(
            *(
                download_icon(client, url, IMAGES_DIR / f"{icon_id}.webp", sem)
                for icon_id, url in unique_images.items()
            )
        )

    out_path = DATA_DIR / "arcana.json"
    out_path.write_text(
        json.dumps(arcana_data, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Done! Wrote {out_path} and {len(unique_images)} icons to {IMAGES_DIR}.")


if __name__ == "__main__":
    asyncio.run(main())
