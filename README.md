# Aion2-AcanaBuild

Structured AION 2 class skills dataset (**Active**, **Stigma**, and **Passive** skills) with local `.webp` skill icons, sourced from [metabot.gg/en/aion-2/skills](https://metabot.gg/en/aion-2/skills).

## Project Structure

```text
Aion2-AcanaBuild/
├── assets/
│   └── images/
│       └── skills/        # Downloaded .webp skill icons (<id>.webp)
├── data/
│   ├── classes.json       # Summary index of all 9 classes
│   ├── assassin.json
│   ├── brawler.json
│   ├── chanter.json
│   ├── cleric.json
│   ├── gladiator.json
│   ├── ranger.json
│   ├── sorcerer.json
│   ├── spiritmaster.json
│   └── templar.json
├── scripts/
│   └── scrape_skills.py   # Async scraper & image downloader
├── tests/
│   └── test_data.py       # Dataset & image integrity tests
└── pyproject.toml
```

## Usage

### Re-scrape Data & Images

```bash
uv sync
uv run python scripts/scrape_skills.py
```

### Run Validation Tests

```bash
uv run pytest
```
