"""Async scraper for AION 2 class skills, stigmas, passives, and icons from metabot.gg."""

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
SKILLS_INDEX_URL = f"{BASE_URL}/en/aion-2/skills"

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
IMAGES_DIR = PROJECT_ROOT / "assets" / "images" / "skills"

CLASS_SLUGS = (
    "gladiator",
    "templar",
    "assassin",
    "ranger",
    "sorcerer",
    "spiritmaster",
    "cleric",
    "chanter",
    "brawler",
)

HEADERS = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def _clean_text(value: str | None) -> str | None:
    if not value:
        return None
    text = re.sub(r"\s+", " ", value).strip()
    if text in ("", "—", "-", "N/A"):
        return None
    return text


def _parse_level(value: str | None) -> int | None:
    if not value:
        return None
    match = re.search(r"(\d+)", value)
    return int(match.group(1)) if match else None


def _extract_direct_image_url(img_tag: Tag | None) -> tuple[str | None, str | None]:
    if not img_tag:
        return None, None
    src = img_tag.get("src") or ""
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


def _normalize_category(heading_text: str) -> str:
    lower = heading_text.lower()
    if "stigma" in lower:
        return "stigma"
    if "passive" in lower:
        return "passive"
    return "active"


def parse_index_html(html: str) -> dict[str, dict[str, Any]]:
    """Parse all class sections and skill rows from the skills index page."""
    soup = BeautifulSoup(html, "lxml")
    classes_data: dict[str, dict[str, Any]] = {}

    for class_slug in CLASS_SLUGS:
        section = soup.find(id=class_slug)
        if not section:
            raise ValueError(f"Missing section for class '{class_slug}' on index page")

        h2 = section.find("h2")
        class_name = class_slug.capitalize()
        if h2:
            h2_text = _clean_text(h2.get_text(" ", strip=True))
            if h2_text:
                class_name = re.sub(r"\s+skills$", "", h2_text, flags=re.IGNORECASE)

        grouped: dict[str, list[dict[str, Any]]] = {
            "active": [],
            "stigma": [],
            "passive": [],
        }

        for h3 in section.find_all("h3"):
            category = _normalize_category(h3.get_text(" ", strip=True))
            table = h3.find_next("table")
            if not table:
                continue

            headers = [
                (_clean_text(th.get_text(" ", strip=True)) or "").lower()
                for th in table.select("thead th")
            ]
            tbody = table.find("tbody") or table
            for row in tbody.find_all("tr"):
                cells = row.find_all(["th", "td"], recursive=False)
                if not cells:
                    continue

                link = row.find("a", href=True)
                if not link:
                    continue

                href = str(link["href"])
                slug = href.rstrip("/").split("/")[-1]
                name = _clean_text(link.get_text(" ", strip=True)) or slug
                icon_id, image_url = _extract_direct_image_url(row.find("img"))

                row_map: dict[str, str | None] = {}
                for idx, header in enumerate(headers):
                    if idx < len(cells):
                        row_map[header] = _clean_text(cells[idx].get_text(" ", strip=True))

                grouped[category].append(
                    {
                        "name": name,
                        "slug": slug,
                        "category": category,
                        "url": f"{BASE_URL}{href}" if href.startswith("/") else href,
                        "unlock_level": _parse_level(row_map.get("unlocks")),
                        "max_level": None,
                        "cooldown": row_map.get("cooldown"),
                        "range": row_map.get("range"),
                        "mp": row_map.get("mp"),
                        "description": None,
                        "specializations_count": None,
                        "daevanion_nodes_count": None,
                        "image": {
                            "id": icon_id,
                            "url": image_url,
                            "local_path": (
                                f"assets/images/skills/{icon_id}.webp" if icon_id else None
                            ),
                        },
                    }
                )

        classes_data[class_slug] = {
            "class": class_slug,
            "class_name": class_name,
            "source_url": f"{SKILLS_INDEX_URL}#{class_slug}",
            "counts": {
                "active": len(grouped["active"]),
                "stigma": len(grouped["stigma"]),
                "passive": len(grouped["passive"]),
                "total": sum(len(v) for v in grouped.values()),
            },
            "skills": grouped,
        }

    return classes_data


def parse_detail_html(html: str) -> dict[str, Any]:
    """Extract skill description, max level, specializations, and Daevanion nodes."""
    soup = BeautifulSoup(html, "lxml")
    details: dict[str, Any] = {
        "description": None,
        "max_level": None,
        "specializations_count": None,
        "daevanion_nodes_count": None,
    }

    # Primary effect quote paragraph
    quote = soup.select_one("p[class*='quote']")
    if quote:
        details["description"] = _clean_text(quote.get_text(" ", strip=True))

    # Parse JSON-LD Thing & FAQPage blocks for structured metadata
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw_json = script.string or script.get_text()
        if not raw_json:
            continue
        try:
            payload = json.loads(raw_json)
        except json.JSONDecodeError:
            continue

        if not isinstance(payload, dict):
            continue

        ld_type = payload.get("@type")
        if ld_type == "Thing":
            desc = str(payload.get("description") or "")
            if m := re.search(r"raised to level\s+(\d+)", desc, re.IGNORECASE):
                details["max_level"] = int(m.group(1))
            if m := re.search(r"(\d+)\s+specializations?", desc, re.IGNORECASE):
                details["specializations_count"] = int(m.group(1))
            if m := re.search(r"(\d+)\s+Daevanion nodes?", desc, re.IGNORECASE):
                details["daevanion_nodes_count"] = int(m.group(1))

        elif ld_type == "FAQPage" and not details["description"]:
            for item in payload.get("mainEntity", []):
                question = str(item.get("name") or "")
                if "what does" in question.lower():
                    answer = item.get("acceptedAnswer", {}).get("text")
                    cleaned = _clean_text(answer)
                    if cleaned:
                        cleaned = re.sub(r"^At level \d+:\s*", "", cleaned)
                        details["description"] = cleaned
                        break

    return details


async def fetch_text_with_retry(
    client: httpx.AsyncClient,
    url: str,
    semaphore: asyncio.Semaphore,
    retries: int = 3,
) -> str:
    """Fetch URL text with bounded concurrency and exponential backoff."""
    async with semaphore:
        for attempt in range(retries):
            try:
                resp = await client.get(url, timeout=20.0)
                resp.raise_for_status()
                return resp.text
            except (httpx.HTTPError, httpx.TimeoutException):
                if attempt == retries - 1:
                    raise
                await asyncio.sleep(0.75 * (2**attempt))
    raise RuntimeError(f"Unreachable retry loop for {url}")


async def download_image_with_retry(
    client: httpx.AsyncClient,
    url: str,
    dest: Path,
    semaphore: asyncio.Semaphore,
    retries: int = 3,
) -> None:
    """Download an image file if it does not already exist locally."""
    if dest.exists() and dest.stat().st_size > 0:
        return

    async with semaphore:
        for attempt in range(retries):
            try:
                resp = await client.get(url, timeout=20.0)
                resp.raise_for_status()
                dest.write_bytes(resp.content)
                return
            except (httpx.HTTPError, httpx.TimeoutException):
                if attempt == retries - 1:
                    raise
                await asyncio.sleep(0.75 * (2**attempt))


async def enrich_skill_and_image(
    client: httpx.AsyncClient,
    skill: dict[str, Any],
    page_sem: asyncio.Semaphore,
    img_sem: asyncio.Semaphore,
) -> None:
    """Fetch skill detail page and download its icon concurrently."""
    detail_task = fetch_text_with_retry(client, skill["url"], page_sem)

    img_info = skill.get("image") or {}
    img_url = img_info.get("url")
    icon_id = img_info.get("id")
    if img_url and icon_id:
        img_dest = IMAGES_DIR / f"{icon_id}.webp"
        img_task = download_image_with_retry(client, img_url, img_dest, img_sem)
        html, _ = await asyncio.gather(detail_task, img_task)
    else:
        html = await detail_task

    skill.update(parse_detail_html(html))


async def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    page_sem = asyncio.Semaphore(8)
    img_sem = asyncio.Semaphore(12)

    async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True) as client:
        print(f"Fetching index: {SKILLS_INDEX_URL}")
        index_html = await fetch_text_with_retry(client, SKILLS_INDEX_URL, page_sem)
        classes_data = parse_index_html(index_html)

        all_skills = [
            skill
            for cls in classes_data.values()
            for cat_list in cls["skills"].values()
            for skill in cat_list
        ]
        print(f"Found {len(classes_data)} classes and {len(all_skills)} skills. Enriching...")

        await asyncio.gather(
            *(enrich_skill_and_image(client, s, page_sem, img_sem) for s in all_skills)
        )

    summary_classes: list[dict[str, Any]] = []
    for class_slug, class_payload in classes_data.items():
        out_path = DATA_DIR / f"{class_slug}.json"
        out_path.write_text(
            json.dumps(class_payload, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        summary_classes.append(
            {
                "class": class_slug,
                "class_name": class_payload["class_name"],
                "file": f"data/{class_slug}.json",
                "counts": class_payload["counts"],
            }
        )

    index_payload = {
        "source": SKILLS_INDEX_URL,
        "total_classes": len(summary_classes),
        "total_skills": sum(c["counts"]["total"] for c in summary_classes),
        "classes": summary_classes,
    }
    (DATA_DIR / "classes.json").write_text(
        json.dumps(index_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(
        f"Done! Wrote {len(summary_classes)} class JSON files "
        f"({index_payload['total_skills']} total skills) and downloaded icons to {IMAGES_DIR}."
    )


if __name__ == "__main__":
    asyncio.run(main())
