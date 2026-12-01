# -*- coding: utf-8 -*-
"""
将 data/destinations.json 导出为规范、可筛选、带动态公式看板的多 Sheet Excel 文件：
data/全球250城目的地母库_v1.0.xlsx
"""

import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT = Path(r"c:\Users\User\Documents\个人开发\抽卡app")
JSON_PATH = ROOT / "data" / "destinations.json"
OUT_XLSX = ROOT / "data" / "全球250城目的地母库_v1.0.xlsx"

TIER_LABEL = {
    "stone": "岩石·周末池",
    "bronze": "青铜·短假池",
    "silver": "白银·长假池",
    "gold": "黄金·超长假池",
}
TIER_FILL = {
    "stone": PatternFill("solid", fgColor="E5E7EB"),
    "bronze": PatternFill("solid", fgColor="F5DFC9"),
    "silver": PatternFill("solid", fgColor="DCE6F2"),
    "gold": PatternFill("solid", fgColor="FBF0C4"),
}
CAT_LABEL = {
    "nature": "风光与探险",
    "resort": "度假与疗愈",
    "culture": "人文与遗迹",
    "metropolis": "都市与艺文",
}
SUBTRACK_LABEL = {
    "N1": "N1 山川荒野与生态",
    "N2": "N2 极地奇观与异星地貌",
    "R1": "R1 海岛海岸与蔚蓝水域",
    "R2": "R2 山居私汤与奢华居停",
    "C1": "C1 世界遗产与古建遗迹",
    "C2": "C2 古城风土与小众秘境",
    "M1": "M1 超级都会与美食烟火",
    "M2": "M2 当代艺术与设计街区",
}
BUDGET_LABEL = {
    "B1": "B1 轻装(≤1.5k)",
    "B2": "B2 舒适(1.5–5k)",
    "B3": "B3 丰盛(5–15k)",
    "B4": "B4 奢远(>15k)",
}
SEASON_MODE_LABEL = {
    "none": "纯常驻",
    "rune_boost": "常驻+炫彩符文",
    "exclusive_only": "纯季节限定",
}

FONT_NAME = "Microsoft YaHei"
THIN_SIDE = Side(border_style="thin", color="D1D5DB")
BORDER_CELL = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)

HEADER_FILL = PatternFill("solid", fgColor="1E293B")
HEADER_FONT = Font(name=FONT_NAME, size=10, bold=True, color="F8FAFC")
SUBHEADER_FILL = PatternFill("solid", fgColor="334155")
TITLE_FONT = Font(name=FONT_NAME, size=14, bold=True, color="0F172A")
SECTION_FONT = Font(name=FONT_NAME, size=11, bold=True, color="1E293B")

FONT_NORMAL = Font(name=FONT_NAME, size=10, color="111827")
FONT_BOLD = Font(name=FONT_NAME, size=10, bold=True, color="111827")
FONT_MUTED = Font(name=FONT_NAME, size=10, color="6B7280")
FONT_STAR5 = Font(name=FONT_NAME, size=10, bold=True, color="92400E")
FONT_EXCL = Font(name=FONT_NAME, size=10, bold=True, color="991B1B")

FILL_STAR5 = PatternFill("solid", fgColor="FEF3C7")
FILL_RESERVE_ROW = PatternFill("solid", fgColor="F8FAFC")
FILL_ACTIVE_BADGE = PatternFill("solid", fgColor="DCFCE7")
FILL_EXCL_BADGE = PatternFill("solid", fgColor="FEE2E2")
FILL_RUNE_BADGE = PatternFill("solid", fgColor="EDE9FE")
FILL_ZEBRA = PatternFill("solid", fgColor="F9FAFB")


def format_months(months: list[int]) -> str:
    if not months:
        return ""
    # 合并连续区间，支持跨年如 [1,2,11,12] -> 11–2月
    s = sorted(set(months))
    if s == list(range(1, 13)):
        return "全年"
    # 检测跨年段
    if 1 in s and 12 in s and len(s) < 12:
        # 找到最大缺口
        missing = [m for m in range(1, 13) if m not in s]
        start_after = (max(missing) % 12) + 1
        ordered = [m for m in s if m >= start_after] + [m for m in s if m < start_after]
    else:
        ordered = s
    ranges = []
    seg = [ordered[0]]
    for m in ordered[1:]:
        if (m - seg[-1]) % 12 == 1:
            seg.append(m)
        else:
            ranges.append(seg)
            seg = [m]
    ranges.append(seg)
    parts = []
    for r in ranges:
        if len(r) == 1:
            parts.append(f"{r[0]}月")
        else:
            parts.append(f"{r[0]}–{r[-1]}月")
    return "、".join(parts)


def format_seasonal_detail(sw: dict) -> str:
    mode = sw.get("mode", "none")
    if mode == "none":
        bs = sw.get("bestSeason", "")
        return f"最佳：{bs}" if bs else "全年适宜"
    runes = sw.get("runes", [])
    parts = []
    for r in runes:
        ms = format_months(r.get("activeMonths", []))
        lbl = r.get("label", "")
        parts.append(f"{ms}({lbl})" if lbl else ms)
    return " / ".join(parts)


COLUMNS = [
    ("编号", 8, "center"),
    ("池层归属", 12, "center"),
    ("假期品阶池", 14, "center"),
    ("星级", 8, "center"),
    ("目的地", 18, "left"),
    ("核心体验副标题", 22, "left"),
    ("一级形态", 13, "center"),
    ("二级评星子赛道", 22, "left"),
    ("最低天数", 10, "center"),
    ("门到门(h)", 11, "center"),
    ("平季预算(¥)", 13, "right"),
    ("预算档", 16, "center"),
    ("季节模式", 15, "center"),
    ("炫彩符文月份 / 最佳航季", 28, "left"),
    ("核心锚点 / 沉3★理由", 38, "left"),
    ("筹备/体验软标签", 20, "left"),
]


def write_cards_sheet(ws, cards: list[dict]):
    ws.views.sheetView[0].showGridLines = True
    # 表头
    ws.row_dimensions[1].height = 28
    for col_idx, (title, width, _) in enumerate(COLUMNS, 1):
        cell = ws.cell(row=1, column=col_idx, value=title)
        cell.font = HEADER_FONT
        cell.fill = HEADER_FILL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = BORDER_CELL
        ws.column_dimensions[get_column_letter(col_idx)].width = width

    # 数据行
    for r_idx, c in enumerate(cards, 2):
        ws.row_dimensions[r_idx].height = 24
        is_active = c["isDefaultActive"]
        stars = c["resourceStars"]
        tier = c["tier"]
        m = c["originMetrics"]["上海"]
        sw = c["seasonalWindow"]
        mode = sw["mode"]
        note = c["highlight"] if is_active else c["tier3Reason"]
        tags = " / ".join(c.get("softTags", []))

        row_vals = [
            c["id"],
            "默认4★+" if is_active else "备选3★",
            TIER_LABEL[tier],
            stars,
            c["title"],
            c["subtitle"],
            CAT_LABEL[c["category"]],
            SUBTRACK_LABEL[c["subTrack"]],
            c["minDays"],
            m["travelHours"],
            m["budgetCNY"],
            BUDGET_LABEL[m["budgetBand"]],
            SEASON_MODE_LABEL[mode],
            format_seasonal_detail(sw),
            note,
            tags,
        ]

        for col_idx, val in enumerate(row_vals, 1):
            cell = ws.cell(row=r_idx, column=col_idx, value=val)
            align_h = COLUMNS[col_idx - 1][2]
            cell.alignment = Alignment(horizontal=align_h, vertical="center", wrap_text=(col_idx >= 14))
            cell.border = BORDER_CELL
            cell.font = FONT_NORMAL if is_active else FONT_MUTED
            if not is_active:
                cell.fill = FILL_RESERVE_ROW

            # 专属格式与视觉色标
            if col_idx == 2 and is_active:
                cell.fill = FILL_ACTIVE_BADGE
                cell.font = Font(name=FONT_NAME, size=10, bold=True, color="166534")
            elif col_idx == 3:
                cell.fill = TIER_FILL[tier]
                cell.font = FONT_BOLD if is_active else FONT_MUTED
            elif col_idx == 4:
                cell.number_format = '0"★"'
                if stars == 5:
                    cell.fill = FILL_STAR5
                    cell.font = FONT_STAR5
                elif stars == 4:
                    cell.font = FONT_BOLD
            elif col_idx == 5:
                cell.font = FONT_BOLD if is_active else FONT_NORMAL
            elif col_idx == 9:
                cell.number_format = '0"天"'
            elif col_idx == 10:
                cell.number_format = '0.0"h"'
            elif col_idx == 11:
                cell.number_format = '¥#,##0'
            elif col_idx == 13:
                if mode == "exclusive_only":
                    cell.fill = FILL_EXCL_BADGE
                    cell.font = FONT_EXCL
                elif mode == "rune_boost":
                    cell.fill = FILL_RUNE_BADGE
                    cell.font = Font(name=FONT_NAME, size=10, color="5B21B6")

    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{len(cards) + 1}"
    ws.freeze_panes = "F2"


def build_summary_sheet(ws, summary: dict):
    ws.views.sheetView[0].showGridLines = True
    ws.column_dimensions["A"].width = 24
    ws.column_dimensions["B"].width = 14
    ws.column_dimensions["C"].width = 14
    ws.column_dimensions["D"].width = 14
    ws.column_dimensions["E"].width = 14
    ws.column_dimensions["F"].width = 16
    ws.column_dimensions["G"].width = 36

    # 标题
    ws["A1"] = "《大航海星图》全球 250 城目的地母库总览看板（L2B 定稿 v1.0）"
    ws["A1"].font = TITLE_FONT
    ws.row_dimensions[1].height = 30
    ws["A2"] = "基准出发地：上海 ｜ 分级硬规则：品阶 = max(游玩天数档, 门到门耗时档)，预算与星级彻底解耦 ｜ 本看板全部统计采用动态公式联动「全量250城总表」"
    ws["A2"].font = FONT_MUTED

    # 表 1：四阶假期池配平（动态公式）
    ws["A4"] = "一、四阶假期池双层漏斗统计（动态联动）"
    ws["A4"].font = SECTION_FONT
    headers1 = ["假期品阶池", "母库合计", "默认4★+池", "5★ 典藏", "4★ 强标杆", "3★ 沉底备选", "默认池5★占比 / 假期规格"]
    ws.row_dimensions[5].height = 24
    for i, h in enumerate(headers1, 1):
        c = ws.cell(5, i, h)
        c.font = HEADER_FONT
        c.fill = HEADER_FILL
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = BORDER_CELL

    tier_rows = [
        ("stone", "岩石·周末池", "1–2天 / ≤3.5h（倒计时14天）"),
        ("bronze", "青铜·短假池", "3–4天 / 3.5–8.0h（倒计时30天）"),
        ("silver", "白银·长假池", "5–7天 / 8.0–13.0h（倒计时90天）"),
        ("gold", "黄金·超长假池", "≥8天 / >13.0h（倒计时365天）"),
    ]
    ref = "'全量250城总表'"
    for idx, (tk, label, hint) in enumerate(tier_rows, 6):
        ws.row_dimensions[idx].height = 22
        ws.cell(idx, 1, label).fill = TIER_FILL[tk]
        ws.cell(idx, 1).font = FONT_BOLD
        ws.cell(idx, 2, f'=COUNTIF({ref}!$C$2:$C$251, A{idx})')
        ws.cell(idx, 3, f'=COUNTIFS({ref}!$C$2:$C$251, A{idx}, {ref}!$B$2:$B$251, "默认4★+")')
        ws.cell(idx, 4, f'=COUNTIFS({ref}!$C$2:$C$251, A{idx}, {ref}!$D$2:$D$251, 5)')
        ws.cell(idx, 5, f'=COUNTIFS({ref}!$C$2:$C$251, A{idx}, {ref}!$D$2:$D$251, 4)')
        ws.cell(idx, 6, f'=COUNTIFS({ref}!$C$2:$C$251, A{idx}, {ref}!$D$2:$D$251, 3)')
        ws.cell(idx, 7, hint).font = FONT_MUTED
        for col in range(1, 8):
            cell = ws.cell(idx, col)
            cell.border = BORDER_CELL
            if 2 <= col <= 6:
                cell.font = FONT_BOLD if col in (2, 3) else FONT_NORMAL
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif col == 1:
                cell.alignment = Alignment(horizontal="center", vertical="center")

    # 合计行
    r_tot = 10
    ws.row_dimensions[r_tot].height = 24
    ws.cell(r_tot, 1, "全球总计").font = FONT_BOLD
    ws.cell(r_tot, 1).alignment = Alignment(horizontal="center", vertical="center")
    for col in range(2, 7):
        col_l = get_column_letter(col)
        c = ws.cell(r_tot, col, f"=SUM({col_l}6:{col_l}9)")
        c.font = FONT_BOLD
        c.alignment = Alignment(horizontal="center", vertical="center")
    c_ratio = ws.cell(r_tot, 7, '=TEXT(D10/C10,"0.0%")&"（严守≤25%红线）｜母库占比 "&TEXT(D10/B10,"0.0%")')
    c_ratio.font = FONT_STAR5
    for col in range(1, 8):
        ws.cell(r_tot, col).fill = PatternFill("solid", fgColor="F1F5F9")
        ws.cell(r_tot, col).border = BORDER_CELL

    # 表 2：四大旅游形态分布（动态公式）
    ws["A12"] = "二、四大旅游形态分布（顶层大牌色：旅行）"
    ws["A12"].font = SECTION_FONT
    headers2 = ["一级旅游形态", "母库张数", "母库占比", "默认4★+池", "5★ 典藏", "3★ 备选层", "涵盖二级评星子赛道"]
    ws.row_dimensions[13].height = 24
    for i, h in enumerate(headers2, 1):
        c = ws.cell(13, i, h)
        c.font = HEADER_FONT
        c.fill = HEADER_FILL
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = BORDER_CELL

    cat_rows = [
        ("风光与探险", "N1 山川荒野与生态 / N2 极地奇观与异星地貌"),
        ("人文与遗迹", "C1 世界遗产与古建遗迹 / C2 古城风土与小众秘境"),
        ("度假与疗愈", "R1 海岛海岸与蔚蓝水域 / R2 山居私汤与奢华居停"),
        ("都市与艺文", "M1 超级都会与美食烟火 / M2 当代艺术与设计街区"),
    ]
    for idx, (clabel, desc) in enumerate(cat_rows, 14):
        ws.row_dimensions[idx].height = 22
        ws.cell(idx, 1, clabel).font = FONT_BOLD
        ws.cell(idx, 1).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(idx, 2, f'=COUNTIF({ref}!$G$2:$G$251, A{idx})')
        ws.cell(idx, 3, f'=B{idx}/$B$10')
        ws.cell(idx, 3).number_format = "0.0%"
        ws.cell(idx, 4, f'=COUNTIFS({ref}!$G$2:$G$251, A{idx}, {ref}!$B$2:$B$251, "默认4★+")')
        ws.cell(idx, 5, f'=COUNTIFS({ref}!$G$2:$G$251, A{idx}, {ref}!$D$2:$D$251, 5)')
        ws.cell(idx, 6, f'=COUNTIFS({ref}!$G$2:$G$251, A{idx}, {ref}!$D$2:$D$251, 3)')
        ws.cell(idx, 7, desc).font = FONT_MUTED
        for col in range(1, 8):
            cell = ws.cell(idx, col)
            cell.border = BORDER_CELL
            if 2 <= col <= 6:
                cell.font = FONT_NORMAL
                cell.alignment = Alignment(horizontal="center", vertical="center")

    # 表 3：12 个月默认池当季炫彩符文覆盖
    ws["A20"] = "三、默认 4★+ 池全年 12 个月「当季炫彩符文」覆盖张数"
    ws["A20"].font = SECTION_FONT
    ws.row_dimensions[21].height = 22
    ws.row_dimensions[22].height = 22
    monthly = summary["monthlyRuneCoverageActive"]
    for i in range(1, 7):
        c1 = ws.cell(21, i, f"{i}月：{monthly[str(i)]} 张")
        c2 = ws.cell(22, i, f"{i+6}月：{monthly[str(i+6)]} 张")
        for c in (c1, c2):
            c.font = FONT_NORMAL
            c.fill = FILL_RUNE_BADGE
            c.alignment = Alignment(horizontal="center", vertical="center")
            c.border = BORDER_CELL

    ws["A24"] = "四、维护说明"
    ws["A24"].font = SECTION_FONT
    notes = [
        "1. 「全量250城总表」已开启首行筛选与前 5 列冻结，可按假期品阶、星级、预算档、形态、季节模式一键筛选浏览。",
        "2. 后四个分池工作表（岩石/青铜/白银/黄金）按星级降序排列，方便直接对照假期长度逐池审阅。",
        "3. 如需删改目的地或调整星级，可直接标注在 Excel 中发给总策划，或修改 design/02b-p2~p5*.md 后重新运行脚本自动同步 JSON/JS/Excel。",
    ]
    for offset, txt in enumerate(notes, 25):
        ws.cell(offset, 1, txt).font = FONT_MUTED


def main():
    payload = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    summary = payload["summary"]
    cards = payload["cards"]

    wb = Workbook()
    ws_sum = wb.active
    ws_sum.title = "总览看板"
    build_summary_sheet(ws_sum, summary)

    ws_all = wb.create_sheet("全量250城总表")
    write_cards_sheet(ws_all, cards)

    for tk, sname in [
        ("stone", "岩石·周末池(44)"),
        ("bronze", "青铜·短假池(68)"),
        ("silver", "白银·长假池(68)"),
        ("gold", "黄金·超长假池(70)"),
    ]:
        ws_t = wb.create_sheet(sname)
        sub = [c for c in cards if c["tier"] == tk]
        sub.sort(key=lambda x: (-x["resourceStars"], x["id"]))
        write_cards_sheet(ws_t, sub)

    wb.save(OUT_XLSX)
    print(f"✅ 已生成规范 Excel：{OUT_XLSX}（共 {len(wb.sheetnames)} 个 Sheet：{', '.join(wb.sheetnames)}）")


if __name__ == "__main__":
    main()
