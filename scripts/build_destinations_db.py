# -*- coding: utf-8 -*-
"""
L2B-P6 全局配平校验与标准数据导出脚本
解析 design/02b-p2~p5*.md 四卷正式定稿清单，执行 L2A v1.0 全量公式校验、跨池查重与 12 月炫彩覆盖校验，
并导出 data/destinations.json 与 data/destinations.mjs。
"""

import json
import re
from pathlib import Path
from collections import Counter

ROOT = Path(r"c:\Users\User\Documents\个人开发\抽卡app")
DESIGN_DIR = ROOT / "design"
DATA_DIR = ROOT / "data"

FILES = [
    ("stone", DESIGN_DIR / "02b-p2-stone-pool.md"),
    ("bronze", DESIGN_DIR / "02b-p3-bronze-pool.md"),
    ("silver", DESIGN_DIR / "02b-p4-silver-pool.md"),
    ("gold", DESIGN_DIR / "02b-p5-gold-pool.md"),
]

TIER_ORDER = ["stone", "bronze", "silver", "gold"]
SUBTRACK_TO_CAT = {
    "N1": "nature", "N2": "nature",
    "R1": "resort", "R2": "resort",
    "C1": "culture", "C2": "culture",
    "M1": "metropolis", "M2": "metropolis",
}
BAND_DEFAULT_CNY = {"B1": 1200, "B2": 3200, "B3": 8500, "B4": 22000}


def calc_days_tier(days: int) -> str:
    if days <= 2:
        return "stone"
    if days <= 4:
        return "bronze"
    if days <= 7:
        return "silver"
    return "gold"


def calc_time_tier(hours: float) -> str:
    if hours <= 3.5:
        return "stone"
    if hours <= 8.0:
        return "bronze"
    if hours <= 13.0:
        return "silver"
    return "gold"


def calc_budget_band(cny: int) -> str:
    if cny <= 1500:
        return "B1"
    if cny <= 5000:
        return "B2"
    if cny <= 15000:
        return "B3"
    return "B4"


def expand_months(start_m: int, end_m: int) -> list[int]:
    if start_m <= end_m:
        return list(range(start_m, end_m + 1))
    return list(range(start_m, 13)) + list(range(1, end_m + 1))


def parse_seasonal(cell: str) -> dict:
    text = cell.replace("**", "").replace("`", "").strip()
    mode = "none"
    if "exclusive_only" in text:
        mode = "exclusive_only"
    elif "rune_boost" in text:
        mode = "rune_boost"

    best_season = ""
    runes = []
    if mode == "none":
        m = re.search(r"最佳[：:]\s*([^）)]+)", text)
        if m:
            best_season = m.group(1).strip()
        elif "全年" in text:
            best_season = "全年适宜"
    else:
        body = re.sub(r"^(exclusive_only|rune_boost)\s*[·・]?\s*", "", text)
        parts = [p.strip() for p in body.split("/") if p.strip()]
        # 支持 "4–5月 / 9–10月(丝路佳季)" 这种共享尾标签
        shared_label = ""
        for p in reversed(parts):
            lm = re.search(r"[（(]([^）)]+)[）)]", p)
            if lm:
                shared_label = lm.group(1).strip()
                break
        for idx, p in enumerate(parts):
            lm = re.search(r"[（(]([^）)]+)[）)]", p)
            label = lm.group(1).strip() if lm else (shared_label or "当季限定")
            months = []
            for rm in re.finditer(r"(\d{1,2})\s*[–—\-~至]\s*(\d{1,2})月", p):
                months.extend(expand_months(int(rm.group(1)), int(rm.group(2))))
            if not months:
                for sm in re.finditer(r"(\d{1,2})月", p):
                    months.append(int(sm.group(1)))
            months = sorted(set(m for m in months if 1 <= m <= 12))
            if months:
                runes.append({
                    "id": f"rune_{idx + 1}",
                    "label": label,
                    "activeMonths": months,
                })
    return {"mode": mode, "runes": runes, "bestSeason": best_season}


def split_title_subtitle(raw: str) -> tuple[str, str]:
    clean = raw.replace("**", "").strip()
    if "·" in clean:
        a, b = clean.split("·", 1)
        return a.strip(), b.strip()
    return clean, ""


def extract_soft_tags(note: str) -> tuple[str, list[str]]:
    tags = []
    m = re.search(r"[；;]\s*\*([^*]+)\*\s*$", note)
    if m:
        raw_tags = re.sub(r"^标签[：:]", "", m.group(1).strip())
        tags = [t.strip() for t in re.split(r"[/、,，]", raw_tags) if t.strip()]
        highlight = note[:m.start()].strip()
        return highlight, tags
    return note.strip(), tags


def parse_file(expected_tier: str, path: Path) -> list[dict]:
    lines = path.read_text(encoding="utf-8").splitlines()
    cards = []
    section = None  # "active" | "reserve"
    for line in lines:
        if "分区一" in line:
            section = "active"
            continue
        if "分区二" in line:
            section = "reserve"
            continue
        if line.startswith("## 四"):
            section = None
            continue
        if not section or not line.startswith("|"):
            continue
        cols = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cols) < 6 or not re.match(r"^`?[SBVG]\d{2}`?$", cols[0]):
            continue

        cid = cols[0].replace("`", "").strip()
        title, subtitle = split_title_subtitle(cols[1])

        if section == "active":
            # 编号 | 旅行单元 | T(方式) | D | 预算B(档) | 形态/子赛道 | 星级 | 季节 | 锚点
            t_m = re.search(r"(\d+(?:\.\d+)?)h", cols[2])
            hours = float(t_m.group(1))
            tr_m = re.search(r"[（(]([^）)]+)[）)]", cols[2])
            transport = tr_m.group(1).strip() if tr_m else ""
            days = int(re.search(r"(\d+)", cols[3]).group(1))
            b_m = re.search(r"¥\s*([\d,]+)", cols[4])
            budget_cny = int(b_m.group(1).replace(",", ""))
            band_m = re.search(r"(B[1-4])", cols[4])
            budget_band = band_m.group(1) if band_m else calc_budget_band(budget_cny)
            st_m = re.search(r"([NRCM][12])", cols[5])
            subtrack = st_m.group(1)
            stars = int(re.search(r"(\d)★", cols[6]).group(1))
            seasonal = parse_seasonal(cols[7])
            highlight, soft_tags = extract_soft_tags(cols[8])
            tier3_reason = ""
        else:
            # 编号 | 旅行单元 | T/D/B档 | 形态/子赛道 | 季节 | 归3★理由
            t_m = re.search(r"(\d+(?:\.\d+)?)h", cols[2])
            hours = float(t_m.group(1))
            d_m = re.search(r"(\d+)\s*天", cols[2])
            days = int(d_m.group(1))
            band_m = re.search(r"(B[1-4])", cols[2])
            budget_band = band_m.group(1)
            budget_cny = BAND_DEFAULT_CNY[budget_band]
            transport = ""
            st_m = re.search(r"([NRCM][12])", cols[3])
            subtrack = st_m.group(1)
            stars = 3
            seasonal = parse_seasonal(cols[4])
            highlight = ""
            soft_tags = []
            tier3_reason = cols[5].strip()

        cards.append({
            "id": cid,
            "domain": "travel",
            "title": title,
            "subtitle": subtitle,
            "fullName": f"{title} · {subtitle}" if subtitle else title,
            "tier": expected_tier,
            "category": SUBTRACK_TO_CAT[subtrack],
            "subTrack": subtrack,
            "minDays": days,
            "resourceStars": stars,
            "isDefaultActive": stars >= 4,
            "originMetrics": {
                "上海": {
                    "travelHours": hours,
                    "transportNote": transport,
                    "budgetCNY": budget_cny,
                    "budgetBand": budget_band,
                }
            },
            "seasonalWindow": seasonal,
            "highlight": highlight,
            "softTags": soft_tags,
            "tier3Reason": tier3_reason,
            "manualTierOverride": None,
            "verificationStatus": "unlit",
        })
    return cards


def main():
    all_cards = []
    for tier, path in FILES:
        parsed = parse_file(tier, path)
        all_cards.extend(parsed)

    # ===== P6 硬校验 =====
    errors = []
    ids = [c["id"] for c in all_cards]
    dup_ids = [k for k, v in Counter(ids).items() if v > 1]
    if dup_ids:
        errors.append(f"重复编号: {dup_ids}")

    titles = [c["title"] for c in all_cards]
    dup_titles = [k for k, v in Counter(titles).items() if v > 1]
    if dup_titles:
        errors.append(f"重复目的地名称: {dup_titles}")

    for c in all_cards:
        m = c["originMetrics"]["上海"]
        dt = calc_days_tier(c["minDays"])
        tt = calc_time_tier(m["travelHours"])
        computed = TIER_ORDER[max(TIER_ORDER.index(dt), TIER_ORDER.index(tt))]
        if computed != c["tier"]:
            errors.append(
                f"公式错位 {c['id']} {c['title']}: D={c['minDays']}({dt}), T={m['travelHours']}h({tt}) -> 公式算得 {computed}, 实际在 {c['tier']}"
            )
        calc_band = calc_budget_band(m["budgetCNY"])
        if calc_band != m["budgetBand"]:
            errors.append(
                f"预算档不一致 {c['id']} {c['title']}: ¥{m['budgetCNY']} 应为 {calc_band}, 标注为 {m['budgetBand']}"
            )

    total = len(all_cards)
    active = [c for c in all_cards if c["isDefaultActive"]]
    reserve = [c for c in all_cards if not c["isDefaultActive"]]
    stars5 = [c for c in active if c["resourceStars"] == 5]

    if len(stars5) / len(active) > 0.25:
        errors.append(f"5★ 突破默认池 25% 红线: {len(stars5)}/{len(active)}")

    # 12 个月默认池炫彩符文覆盖检查
    month_active_hits = {m: 0 for m in range(1, 13)}
    for c in active:
        for r in c["seasonalWindow"]["runes"]:
            for m in r["activeMonths"]:
                month_active_hits[m] += 1
    empty_months = [m for m, cnt in month_active_hits.items() if cnt == 0]
    if empty_months:
        errors.append(f"默认池以下月份无当季炫彩符文: {empty_months}")

    # 统计汇总
    summary = {
        "version": "1.0.0",
        "origin": "上海",
        "totalCards": total,
        "defaultActiveCount": len(active),
        "reserveTier3Count": len(reserve),
        "star5Count": len(stars5),
        "star5RatioInActive": round(len(stars5) / len(active), 4),
        "star5RatioInMaster": round(len(stars5) / total, 4),
        "byTier": {
            t: {
                "total": sum(1 for c in all_cards if c["tier"] == t),
                "active": sum(1 for c in active if c["tier"] == t),
                "star5": sum(1 for c in active if c["tier"] == t and c["resourceStars"] == 5),
                "reserve": sum(1 for c in reserve if c["tier"] == t),
            }
            for t in TIER_ORDER
        },
        "byCategoryMaster": dict(Counter(c["category"] for c in all_cards)),
        "byCategoryActive": dict(Counter(c["category"] for c in active)),
        "bySubTrackMaster": dict(Counter(c["subTrack"] for c in all_cards)),
        "bySeasonalModeActive": dict(Counter(c["seasonalWindow"]["mode"] for c in active)),
        "monthlyRuneCoverageActive": month_active_hits,
    }

    print("=== P6 全局校验报告 ===")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    if errors:
        print("\n❌ 发现异常:")
        for e in errors:
            print("  -", e)
        raise SystemExit(1)
    else:
        print("\n✅ 全部 6 项 P6 硬校验 100% 通过！零重复、零公式错位、零预算错档、12个月炫彩不断档！")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    json_path = DATA_DIR / "destinations.json"
    mjs_path = DATA_DIR / "destinations.mjs"

    payload = {"summary": summary, "cards": all_cards}
    json_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    mjs_content = (
        "/**\n"
        " * 《大航海星图》V1 全球 250 城目的地母库（L2B 定稿 v1.0 自动导出）\n"
        " * 由 scripts/build_destinations_db.py 基于 design/02b-p2~p5*.md 生成并全量校验。\n"
        " */\n\n"
        f"export const POOL_SUMMARY = {json.dumps(summary, ensure_ascii=False, indent=2)};\n\n"
        f"export const DESTINATIONS = {json.dumps(all_cards, ensure_ascii=False, indent=2)};\n"
    )
    mjs_path.write_text(mjs_content, encoding="utf-8")
    print(f"已导出:\n  - {json_path}\n  - {mjs_path}")


if __name__ == "__main__":
    main()
