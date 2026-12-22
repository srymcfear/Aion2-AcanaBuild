"""Validation tests for AION 2 class skill JSON datasets and downloaded icons."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"

EXPECTED_CLASSES = (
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

EXPECTED_CATEGORIES = ("active", "stigma", "passive")


def test_classes_index_exists_and_valid() -> None:
    index_path = DATA_DIR / "classes.json"
    assert index_path.exists(), "Missing data/classes.json"
    data = json.loads(index_path.read_text(encoding="utf-8"))
    assert data["total_classes"] == len(EXPECTED_CLASSES)
    assert data["total_skills"] > 0
    found_slugs = {item["class"] for item in data["classes"]}
    assert found_slugs == set(EXPECTED_CLASSES)


@pytest.mark.parametrize("class_slug", EXPECTED_CLASSES)
def test_class_json_structure_and_images(class_slug: str) -> None:
    class_path = DATA_DIR / f"{class_slug}.json"
    assert class_path.exists(), f"Missing {class_path}"

    payload = json.loads(class_path.read_text(encoding="utf-8"))
    assert payload["class"] == class_slug
    assert payload["class_name"]
    assert payload["counts"]["total"] > 0

    total_counted = 0
    for category in EXPECTED_CATEGORIES:
        skills = payload["skills"][category]
        assert isinstance(skills, list)
        assert len(skills) > 0, f"{class_slug} has no {category} skills"
        assert payload["counts"][category] == len(skills)
        total_counted += len(skills)

        for skill in skills:
            assert skill["name"]
            assert skill["slug"]
            assert skill["category"] == category
            assert skill["url"].startswith("https://metabot.gg/en/aion-2/skills/")
            image = skill["image"]
            if image["id"] is not None:
                assert image["url"].startswith("https://"), f"Missing image url for {skill['slug']}"
                local_path = PROJECT_ROOT / image["local_path"]
                assert local_path.exists(), f"Missing local image: {local_path}"
                assert local_path.stat().st_size > 0, f"Empty local image: {local_path}"
            else:
                assert image["url"] is None and image["local_path"] is None

    assert payload["counts"]["total"] == total_counted
