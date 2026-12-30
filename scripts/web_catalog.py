#!/usr/bin/env python3
"""Validate docs/web_catalog.json and generate docs/web_catalog.md deterministically."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG_JSON = ROOT / "docs" / "web_catalog.json"
CATALOG_MD = ROOT / "docs" / "web_catalog.md"
WEB_PKG_DIR = ROOT / "packages" / "web"

EXPECTED_CATEGORIES = ("app", "content", "commerce")
CATEGORY_LABELS = {
    "app": "App — Authenticated Web Apps & SaaS",
    "content": "Content — Marketing, Editorial & Docs",
    "commerce": "Commerce — Catalog, Checkout, Booking & Community",
}
TIER_LABELS = {
    0: "Tier 0 (0B JS / 0B WASM)",
    1: "Tier 1 (blood-tap / 0B WASM)",
    2: "Tier 2 (WASM Island)",
}
REQUIRED_STR_FIELDS = (
    "category",
    "family",
    "family_zh",
    "slug",
    "route_slug",
    "title",
    "title_zh",
    "api",
    "use",
    "use_zh",
)


def load_web_sources() -> str:
    if not WEB_PKG_DIR.is_dir():
        return ""
    return "\n".join(
        path.read_text(encoding="utf-8")
        for path in sorted(WEB_PKG_DIR.glob("*.blood"))
        if not path.name.endswith("_tests.blood")
    )


def validate_catalog(data: dict, check_sources: bool) -> list[dict]:
    patterns = data.get("patterns")
    if not isinstance(patterns, list) or not patterns:
        raise ValueError("docs/web_catalog.json: patterns must be a non-empty list")

    categories = tuple(data.get("categories", []))
    if categories != EXPECTED_CATEGORIES:
        raise ValueError(
            f"docs/web_catalog.json: expected categories {EXPECTED_CATEGORIES}, got {categories}"
        )

    web_sources = load_web_sources() if check_sources else ""
    seen_slugs: set[str] = set()
    seen_routes: set[str] = set()
    family_counts: dict[str, int] = {}
    tier_counts = {"0": 0, "1": 0, "2": 0}

    for row in patterns:
        for field in REQUIRED_STR_FIELDS:
            val = row.get(field)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"invalid or empty field '{field}' in row: {row}")

        cat = row["category"]
        if cat not in EXPECTED_CATEGORIES:
            raise ValueError(f"unknown category '{cat}' for {row['slug']}")

        slug = row["slug"]
        route_slug = row["route_slug"]
        if not slug.startswith("web:"):
            raise ValueError(f"slug must start with 'web:': {slug}")
        if slug != f"web:{route_slug}":
            raise ValueError(f"route_slug mismatch for {slug}: got '{route_slug}'")
        if slug in seen_slugs:
            raise ValueError(f"duplicate slug: {slug}")
        if route_slug in seen_routes:
            raise ValueError(f"duplicate route_slug: {route_slug}")
        seen_slugs.add(slug)
        seen_routes.add(route_slug)

        tier = row.get("tier")
        if tier not in (0, 1, 2):
            raise ValueError(f"invalid tier {tier!r} for {slug}")
        tier_counts[str(tier)] += 1

        api = row["api"]
        if not api.startswith("bloodlineui.web."):
            raise ValueError(f"expected bloodlineui.web.* API for {slug}: {api}")
        fn_name = api.split(".")[-1]
        if web_sources:
            if f"pub fn {fn_name}(" not in web_sources and f"pub fn {fn_name}<" not in web_sources:
                raise ValueError(f"public API missing in packages/web/ for {slug}: {fn_name}")

        family_counts[row["family"]] = family_counts.get(row["family"], 0) + 1

    for fam, count in sorted(family_counts.items()):
        if not 3 <= count <= 5:
            raise ValueError(f"{fam}: expected 3-5 distinct variants, got {count}")

    if data.get("category_count") != len(EXPECTED_CATEGORIES):
        raise ValueError("category_count mismatch in docs/web_catalog.json")
    if data.get("family_count") != len(family_counts):
        raise ValueError(
            f"family_count mismatch: header={data.get('family_count')}, actual={len(family_counts)}"
        )
    if data.get("design_count") != len(patterns):
        raise ValueError(
            f"design_count mismatch: header={data.get('design_count')}, actual={len(patterns)}"
        )
    if data.get("tier_counts") != tier_counts:
        raise ValueError(
            f"tier_counts mismatch: header={data.get('tier_counts')}, actual={tier_counts}"
        )

    return patterns


def render_markdown(data: dict, patterns: list[dict]) -> str:
    tc = data["tier_counts"]
    lines = [
        "# BloodlineUI 网页端场景索引 (`bloodlineui.web`)",
        "",
        f"共 {data['category_count']} 大产品类别、{data['family_count']} 类场景、{data['design_count']} 种独立设计"
        f"（Tier 0 零 JS：{tc['0']} · Tier 1 `blood-tap`：{tc['1']} · Tier 2 WASM Island：{tc['2']}）。",
        "",
    ]
    for cat in EXPECTED_CATEGORIES:
        lines.append(f"## {CATEGORY_LABELS[cat]}")
        lines.append("")
        lines.append("| 场景 | 设计 | API | 层级 | 适用时机 |")
        lines.append("|---|---|---|---|---|")
        for row in patterns:
            if row["category"] != cat:
                continue
            fam_short = row["family_zh"].split(" / ")[-1]
            tier_badge = TIER_LABELS[row["tier"]]
            lines.append(
                f"| {fam_short} | {row['title_zh']} ({row['title']}) | `{row['api']}` | {tier_badge} | {row['use_zh']} |"
            )
        lines.append("")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate/generate BloodlineUI web catalog.")
    parser.add_argument("--check", action="store_true", help="Fail if docs/web_catalog.md is out of date.")
    parser.add_argument(
        "--skip-source-check",
        action="store_true",
        help="Skip verifying public API symbols against packages/web/*.blood.",
    )
    args = parser.parse_args()

    data = json.loads(CATALOG_JSON.read_text(encoding="utf-8"))
    check_sources = not args.skip_source_check and WEB_PKG_DIR.is_dir() and any(WEB_PKG_DIR.glob("*.blood"))
    patterns = validate_catalog(data, check_sources=check_sources)
    md_text = render_markdown(data, patterns)

    if args.check:
        if not CATALOG_MD.exists() or CATALOG_MD.read_text(encoding="utf-8") != md_text:
            raise SystemExit("web catalog drift: run python3 scripts/web_catalog.py")
    else:
        CATALOG_MD.write_text(md_text, encoding="utf-8")

    src_note = "verified against packages/web" if check_sources else "manifest-only (packages/web pending)"
    tc = data["tier_counts"]
    print(
        f"{data['category_count']} categories, {data['family_count']} families, "
        f"{data['design_count']} web designs (T0={tc['0']}, T1={tc['1']}, T2={tc['2']}; {src_note})"
    )


if __name__ == "__main__":
    main()
