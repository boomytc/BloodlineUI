#!/usr/bin/env python3
"""Validate docs/mobile_patterns/*.json and generate mobile catalog artifacts deterministically."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERNS_DIR = ROOT / "docs" / "mobile_patterns"
MOBILE_PKG_DIR = ROOT / "packages" / "mobile"
STUDIO_MOBILE_DIR = ROOT / "apps" / "studio_mobile"
CATALOG_JSON = ROOT / "docs" / "mobile_catalog.json"
CATALOG_MD = ROOT / "docs" / "mobile_catalog.md"
STUDIO_CATALOG_BLOOD = STUDIO_MOBILE_DIR / "catalog.blood"

CATEGORIES = ("navigation", "forms", "collections", "overlays", "workflows", "tablet")
CATEGORY_LABELS = {
    "navigation": "Navigation — Mobile Navigation & Shell",
    "forms": "Forms — Touch Forms, Controls & IME",
    "collections": "Collections — Lists, Cards & Media",
    "overlays": "Overlays — Gestures, Sheets & System Feedback",
    "workflows": "Workflows — End-to-End Mobile Flows",
    "tablet": "Tablet — Tablet & Foldable Adaptive Layouts",
}
CATEGORY_PREFIXES = {
    "navigation": "mobile:nav-",
    "forms": "mobile:form-",
    "collections": "mobile:col-",
    "overlays": "mobile:ovl-",
    "workflows": "mobile:flow-",
    "tablet": "mobile:tab-",
}
VALID_PLATFORMS = {"ios", "android"}
VALID_FORM_FACTORS = {"phone", "tablet"}
REQUIRED_STR_FIELDS = (
    "category",
    "family",
    "family_zh",
    "slug",
    "api",
    "title_en",
    "title_zh",
    "summary_en",
    "summary_zh",
    "probe_kind",
)
IDENTIFIER_RE = re.compile(r"^[a-z][a-z0-9_]*$")


def load_mobile_sources() -> str:
    if not MOBILE_PKG_DIR.is_dir():
        return ""
    return "\n".join(
        path.read_text(encoding="utf-8")
        for path in sorted(MOBILE_PKG_DIR.glob("*.blood"))
        if not path.name.endswith("_tests.blood")
    )


def load_and_validate_patterns(check_sources: bool) -> list[dict]:
    rows: list[dict] = []
    seen_slugs: set[str] = set()
    seen_apis: set[str] = set()
    seen_categories: set[str] = set()
    covered_platforms: set[str] = set()
    covered_form_factors: set[str] = set()
    family_counts: dict[str, int] = {}

    mobile_sources = load_mobile_sources() if check_sources else ""
    if check_sources and not mobile_sources:
        raise ValueError(f"packages/mobile/*.blood not found in {MOBILE_PKG_DIR}")

    for category in CATEGORIES:
        manifest_path = PATTERNS_DIR / f"{category}.json"
        if not manifest_path.is_file():
            raise ValueError(f"missing mobile pattern manifest: {manifest_path}")
        try:
            entries = json.loads(manifest_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise ValueError(f"invalid JSON in {manifest_path}: {exc}") from exc
        if not isinstance(entries, list) or not entries:
            raise ValueError(f"manifest must be a non-empty JSON array: {manifest_path}")

        prefix = CATEGORY_PREFIXES[category]
        for entry in entries:
            if not isinstance(entry, dict):
                raise ValueError(f"expected object entry in {manifest_path}")
            for field in REQUIRED_STR_FIELDS:
                val = entry.get(field)
                if not isinstance(val, str) or not val.strip():
                    raise ValueError(f"missing or empty '{field}' in {manifest_path}: {entry}")

            if entry["category"] != category:
                raise ValueError(
                    f"category mismatch in {manifest_path}: expected '{category}', got '{entry['category']}'"
                )
            seen_categories.add(category)

            slug = entry["slug"]
            if not slug.startswith(prefix):
                raise ValueError(f"slug '{slug}' in {manifest_path} must start with '{prefix}'")
            if slug in seen_slugs:
                raise ValueError(f"duplicate slug: {slug}")
            seen_slugs.add(slug)

            api = entry["api"]
            if not api.startswith("bloodlineui.mobile."):
                raise ValueError(f"expected bloodlineui.mobile.* API for {slug}: {api}")
            fn_name = api[len("bloodlineui.mobile.") :]
            if not IDENTIFIER_RE.match(fn_name):
                raise ValueError(f"invalid API function identifier for {slug}: {api}")
            if api in seen_apis:
                raise ValueError(f"duplicate API '{api}' for {slug}")
            seen_apis.add(api)

            if check_sources:
                if f"pub fn {fn_name}(" not in mobile_sources and f"pub fn {fn_name}<" not in mobile_sources:
                    raise ValueError(f"public API missing in packages/mobile/ for {slug}: {fn_name}")

            platforms = entry.get("platforms")
            if (
                not isinstance(platforms, list)
                or not platforms
                or any(not isinstance(p, str) or p not in VALID_PLATFORMS for p in platforms)
                or len(set(platforms)) != len(platforms)
            ):
                raise ValueError(f"invalid platforms {platforms!r} for {slug}")
            covered_platforms.update(platforms)

            form_factors = entry.get("form_factors")
            if (
                not isinstance(form_factors, list)
                or not form_factors
                or any(not isinstance(f, str) or f not in VALID_FORM_FACTORS for f in form_factors)
                or len(set(form_factors)) != len(form_factors)
            ):
                raise ValueError(f"invalid form_factors {form_factors!r} for {slug}")
            covered_form_factors.update(form_factors)

            family = entry["family"]
            family_counts[family] = family_counts.get(family, 0) + 1
            rows.append(entry)

    if len(seen_categories) != len(CATEGORIES):
        missing = sorted(set(CATEGORIES) - seen_categories)
        raise ValueError(f"missing mobile categories: {missing}")

    if covered_platforms != VALID_PLATFORMS:
        raise ValueError(f"catalog must cover both iOS and Android, got {sorted(covered_platforms)}")

    if covered_form_factors != VALID_FORM_FACTORS:
        raise ValueError(f"catalog must cover both phone and tablet, got {sorted(covered_form_factors)}")

    for family, count in sorted(family_counts.items()):
        if not 3 <= count <= 5:
            raise ValueError(f"{family}: expected 3-5 distinct variants, got {count}")

    return rows


def build_catalog_json(rows: list[dict]) -> str:
    family_count = len({r["family"] for r in rows})
    phone_count = sum("phone" in r["form_factors"] for r in rows)
    tablet_count = sum("tablet" in r["form_factors"] for r in rows)
    data = {
        "category_count": len(CATEGORIES),
        "family_count": family_count,
        "design_count": len(rows),
        "categories": list(CATEGORIES),
        "form_factor_counts": {
            "phone": phone_count,
            "tablet": tablet_count,
        },
        "patterns": rows,
    }
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def build_catalog_markdown(rows: list[dict]) -> str:
    family_count = len({r["family"] for r in rows})
    phone_count = sum("phone" in r["form_factors"] for r in rows)
    tablet_count = sum("tablet" in r["form_factors"] for r in rows)
    lines = [
        "# BloodlineUI 原生移动端场景索引 (`bloodlineui.mobile`)",
        "",
        f"共 {len(CATEGORIES)} 大类、{family_count} 类场景、{len(rows)} 种差异化设计"
        f"（支持手机 Phone：{phone_count} · 支持平板/折叠屏 Tablet：{tablet_count} · 全量覆盖 iOS + Android）。",
        "",
    ]
    for category in CATEGORIES:
        lines.append(f"## {CATEGORY_LABELS[category]}")
        lines.append("")
        lines.append("| 场景 | 设计 | API | 形态 | 适用时机 |")
        lines.append("|---|---|---|---|---|")
        for row in rows:
            if row["category"] != category:
                continue
            fam_short = row["family_zh"].split(" / ")[-1]
            ff_label = " / ".join(f.title() for f in row["form_factors"])
            lines.append(
                f"| {fam_short} | {row['title_zh']} ({row['title_en']}) | `{row['api']}` | {ff_label} | {row['summary_zh']} |"
            )
        lines.append("")
    return "\n".join(lines)


def build_studio_catalog_blood(rows: list[dict]) -> str:
    count = len(rows)
    out = [
        "// Generated by scripts/mobile_catalog.py from docs/mobile_patterns/*.json.",
        "namespace studio_mobile",
        "",
    ]
    str_fields = (
        ("SLUGS", "slug"),
        ("CATEGORIES", "category"),
        ("FAMILIES", "family"),
        ("FAMILIES_ZH", "family_zh"),
        ("TITLES_EN", "title_en"),
        ("TITLES_ZH", "title_zh"),
        ("SUMMARIES_EN", "summary_en"),
        ("SUMMARIES_ZH", "summary_zh"),
        ("PROBE_KINDS", "probe_kind"),
    )
    for const_name, field in str_fields:
        out.append(f"priv const {const_name}: [str; {count}] = [")
        for row in rows:
            out.append("    " + json.dumps(row[field], ensure_ascii=False) + ",")
        out.append("]")
        out.append("")

    out.append(f"priv const SUPPORTS_PHONE: [bool; {count}] = [")
    for row in rows:
        out.append("    " + ("true," if "phone" in row["form_factors"] else "false,"))
    out.append("]")
    out.append("")

    out.append(f"priv const SUPPORTS_TABLET: [bool; {count}] = [")
    for row in rows:
        out.append("    " + ("true," if "tablet" in row["form_factors"] else "false,"))
    out.append("]")
    out.append("")

    out.append("priv fn show_pattern(s: Model, mut v: ui.View<Msg>, id: str) {")
    for category in CATEGORIES:
        prefix = CATEGORY_PREFIXES[category]
        out.append(f'    if id.starts_with("{prefix}") {{ pattern_{category}(s, mut v, id); return }}')
    out.append("}")
    out.append("")
    return "\n".join(out)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Validate docs/mobile_patterns/*.json and generate BloodlineUI mobile catalog files."
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--schema-only",
        action="store_true",
        help="Validate docs/mobile_patterns/*.json schema without checking packages/mobile or writing artifacts.",
    )
    mode.add_argument(
        "--check",
        action="store_true",
        help="Verify manifests, packages/mobile public APIs, and generated catalog artifacts are up to date.",
    )
    mode.add_argument(
        "--generate",
        action="store_true",
        help="Write docs/mobile_catalog.json, docs/mobile_catalog.md, and apps/studio_mobile/catalog.blood.",
    )
    parser.add_argument(
        "--emit-studio",
        action="store_true",
        help="Emit apps/studio_mobile/catalog.blood even if apps/studio_mobile does not yet exist.",
    )
    args = parser.parse_args()

    rows = load_and_validate_patterns(check_sources=args.check)
    family_count = len({r["family"] for r in rows})
    phone_count = sum("phone" in r["form_factors"] for r in rows)
    tablet_count = sum("tablet" in r["form_factors"] for r in rows)

    if args.schema_only:
        print(
            f"{len(CATEGORIES)} categories, {family_count} families, {len(rows)} mobile designs "
            f"(phone={phone_count}, tablet={tablet_count}; schema-only OK)"
        )
        return

    json_text = build_catalog_json(rows)
    md_text = build_catalog_markdown(rows)
    blood_text = build_studio_catalog_blood(rows)

    if args.check:
        if not CATALOG_JSON.is_file() or CATALOG_JSON.read_text(encoding="utf-8") != json_text:
            raise SystemExit("mobile catalog drift in docs/mobile_catalog.json: run python3 scripts/mobile_catalog.py --generate")
        if not CATALOG_MD.is_file() or CATALOG_MD.read_text(encoding="utf-8") != md_text:
            raise SystemExit("mobile catalog drift in docs/mobile_catalog.md: run python3 scripts/mobile_catalog.py --generate")
        if not STUDIO_CATALOG_BLOOD.is_file() or STUDIO_CATALOG_BLOOD.read_text(encoding="utf-8") != blood_text:
            raise SystemExit(
                "mobile catalog drift in apps/studio_mobile/catalog.blood: run python3 scripts/mobile_catalog.py --generate"
            )
        print(
            f"{len(CATEGORIES)} categories, {family_count} families, {len(rows)} mobile designs "
            f"(phone={phone_count}, tablet={tablet_count}; verified against packages/mobile)"
        )
        return

    CATALOG_JSON.write_text(json_text, encoding="utf-8")
    CATALOG_MD.write_text(md_text, encoding="utf-8")
    emitted_studio = False
    if args.emit_studio or STUDIO_MOBILE_DIR.is_dir():
        STUDIO_MOBILE_DIR.mkdir(parents=True, exist_ok=True)
        STUDIO_CATALOG_BLOOD.write_text(blood_text, encoding="utf-8")
        emitted_studio = True

    studio_note = " + apps/studio_mobile/catalog.blood" if emitted_studio else " (studio_mobile pending)"
    print(
        f"{len(CATEGORIES)} categories, {family_count} families, {len(rows)} mobile designs "
        f"(phone={phone_count}, tablet={tablet_count}; generated docs/mobile_catalog.{{json,md}}{studio_note})"
    )


if __name__ == "__main__":
    main()
