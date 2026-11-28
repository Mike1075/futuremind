# -*- coding: utf-8 -*-
"""
把 2027 年《个人实相的本质》公益陪伴课 12 份月度文稿解析成结构化数据。

产出：
  1. <out>/days.json            —— 365 天的四板块内容（给 import_db.py / gen_audio.py 用）
  2. lib/courses/seth2027-sources.json —— 每天的「出处」链接（网站课程页读它）

用法：
  python -X utf8 scripts/seth2027/parse.py [材料目录]
"""
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DEFAULT_SRC = Path(r"C:\陶子的文件\工作盘\工作安排\2026年赛斯金句\网站2027冥想材料")
OUT_DIR = Path(__file__).resolve().parent / "out"
SOURCES_JSON = REPO / "lib" / "courses" / "seth2027-sources.json"

SETH_BASE = "https://www.seth.org.cn/commentary/personal-reality"
DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

# 赛斯网站解读页里，每章正文有「### 第N节」锚点的节号（事实源：sethonline/commentary/books/personal-reality/*.md）
CHAPTER_ANCHORS = {
    0: [609], 1: [610, 613], 2: [614, 615, 616], 3: [617, 618, 619],
    4: [620, 621, 622, 623], 5: [624, 625, 626], 6: [627, 628, 629, 630],
    7: [631, 632], 8: [633, 634, 635], 9: [636, 637, 638],
    10: [639, 640, 641, 642], 11: [643, 644, 645, 646], 12: [647, 648, 649],
    13: [650, 651, 653], 14: [654, 655], 15: [656, 657, 658], 16: [659, 660],
    17: [661, 662, 663, 664], 18: [665, 666], 19: [667, 668, 669],
    20: [670, 671, 672], 21: [673, 674, 675], 22: [676, 677],
}
# 没有单独锚点、但确属某章的节（只能链到章页）
SESSION_NO_ANCHOR = {611: 1, 612: 1, 652: 13}
SESSION_TO_CHAPTER = {s: c for c, ss in CHAPTER_ANCHORS.items() for s in ss}

CN_DIGIT = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
CN_NUM = "一二三四五六七八九十"


def cn2int(s: str) -> int:
    if s.isdigit():
        return int(s)
    if "十" not in s:
        return CN_DIGIT[s]
    left, _, right = s.partition("十")
    return (CN_DIGIT[left] if left else 1) * 10 + (CN_DIGIT[right] if right else 0)


def int2cn(n: int) -> str:
    if n < 10:
        return "零一二三四五六七八九"[n]
    tens, ones = divmod(n, 10)
    return ("" if tens == 1 else "零一二三四五六七八九"[tens]) + "十" + ("" if ones == 0 else "零一二三四五六七八九"[ones])


def chapter_label(n: int) -> str:
    return "序" if n == 0 else f"第{int2cn(n)}章"


def parse_chapters(text: str):
    """从出处文字里取出提到的章号（有序去重）。"""
    found = []

    def add(n):
        if 0 <= n <= 22 and n not in found:
            found.append(n)

    if re.search(r"序言|导言|(?<![顺次程])序(?!列)", text):
        add(0)
    num = rf"[{CN_NUM}]+"
    # 区间：第八至十二章 / 第十五–十七章 / 第十四章–第十五章
    for m in re.finditer(rf"第({num})章?\s*[至–—\-~]\s*第?({num})章", text):
        a, b = cn2int(m.group(1)), cn2int(m.group(2))
        for n in range(min(a, b), max(a, b) + 1):
            add(n)
    # 并列：第十四、十五、十九章
    for m in re.finditer(rf"第((?:{num}[、,，])+{num})章", text):
        for part in re.split(r"[、,，]", m.group(1)):
            add(cn2int(part))
    # 单章：第X章
    for m in re.finditer(rf"第({num})章", text):
        add(cn2int(m.group(1)))
    return found


def parse_sessions(text: str):
    """取出节号（609–677），区间展开。"""
    found = []
    for m in re.finditer(r"(\d{3})\s*[–—\-~]\s*(\d{3})", text):
        a, b = int(m.group(1)), int(m.group(2))
        for s in range(min(a, b), max(a, b) + 1):
            if 609 <= s <= 677 and s not in found:
                found.append(s)
    for m in re.finditer(r"\d{3}", text):
        s = int(m.group(0))
        if 609 <= s <= 677 and s not in found:
            found.append(s)
    return sorted(found)


def build_source(raw: str):
    """
    raw: 「《个人实相的本质》第一章 · 第610节」
    返回 {text, links:[{label,url}], warnings:[...]}
    """
    rest = raw.replace("《个人实相的本质》", "")
    chapters = parse_chapters(rest)
    sessions = parse_sessions(rest)
    links, warnings, covered = [], [], set()

    for s in sessions:
        if s in SESSION_TO_CHAPTER:
            ch = SESSION_TO_CHAPTER[s]
            url = f"{SETH_BASE}/{ch}#session-{s}"
        else:
            ch = SESSION_NO_ANCHOR[s]
            url = f"{SETH_BASE}/{ch}"
        if chapters and ch not in chapters:
            if ch + 1 in chapters:
                # 书里一节常跨两章：前半收尾上一章，后半开启下一章。解读页把「### 第N节」标题
                # 放在上一章，下一章开头（第一个节标题之前）讲的就是这一节的后半。
                # 文稿指明是下一章 → 链到下一章页首。
                ch = ch + 1
                url = f"{SETH_BASE}/{ch}"
            else:
                warnings.append(f"第{s}节在{chapter_label(ch)}，文稿写的是 {'、'.join(chapter_label(c) for c in chapters)}（按节号链接）")
        covered.add(ch)
        links.append({"label": f"{chapter_label(ch)} · 第{s}节", "url": url, "_ch": ch, "_s": s})

    for ch in chapters:
        if ch not in covered:
            links.append({"label": chapter_label(ch), "url": f"{SETH_BASE}/{ch}", "_ch": ch, "_s": 0})

    links.sort(key=lambda x: (x["_ch"], x["_s"]))
    for l in links:
        del l["_ch"], l["_s"]

    if not links:  # 全书总结、季度回望等：链到整本书的解读目录
        links.append({"label": "全书解读目录", "url": SETH_BASE})
    return {"text": raw, "links": links, "warnings": warnings}


DAY_HEAD = re.compile(r"^### \*\*【(\d{1,2})月(\d{1,2})日[：:](.+?)】\*\*\s*$", re.M)
META = re.compile(r"^\*\((2027-\d\d-\d\d) (星期.) · 对应(.+?)\)\*\s*$", re.M)
SEC = [
    ("insight", r"^\*\*一、核心洞见\*\*\s*$"),
    ("deep", r"^\*\*二、深度解读\*\*\s*$"),
    ("guide", r"^\*\*三、3[–\-—]4\s*分钟冥想引导词\*\*\s*$"),
    ("practice", r"^\*\*四、生活中的小练习\*\*\s*$"),
]


def clean(block: str) -> str:
    # 有的月份在两天之间插了「## 第二周｜……」这类周标题，不属于前一天的内容
    block = re.split(r"\n#{1,6} ", block, maxsplit=1)[0]
    block = re.sub(r"\n-{3,}\s*$", "", block.strip())
    return block.strip()


def parse_month(path: Path, month: int):
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    heads = list(DAY_HEAD.finditer(text))
    days = []
    for i, h in enumerate(heads):
        body = text[h.end(): heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        m, d, title = int(h.group(1)), int(h.group(2)), h.group(3).strip()
        assert m == month, f"{path.name}: 标题月份 {m} 与文件月份 {month} 不符"
        meta = META.search(body)
        assert meta, f"{month}月{d}日 缺少「对应」行"
        assert meta.group(1) == f"2027-{month:02d}-{d:02d}", f"{month}月{d}日 日期行不一致：{meta.group(1)}"
        pos = []
        for key, pat in SEC:
            sm = re.search(pat, body, re.M)
            assert sm, f"{month}月{d}日 缺少板块 {key}"
            pos.append((key, sm.start(), sm.end()))
        assert [p[1] for p in pos] == sorted(p[1] for p in pos), f"{month}月{d}日 板块顺序不对"
        parts = {}
        for j, (key, _s, e) in enumerate(pos):
            end = pos[j + 1][1] if j + 1 < len(pos) else len(body)
            parts[key] = clean(body[e:end])
            assert len(parts[key]) > 80, f"{month}月{d}日 板块 {key} 内容过短"
        assert "**引导语：**" in parts["guide"], f"{month}月{d}日 没有引导语"
        # 金句是 markdown 引用块（> “……”），网站排版器不认 >，去掉前缀免得页面上露出一个大于号
        assert parts["insight"].startswith(">"), f"{month}月{d}日 核心洞见不是以金句开头"
        parts["insight"] = re.sub(r"^>\s?", "", parts["insight"], flags=re.M)
        days.append({
            "month": month, "day": d, "date": meta.group(1), "weekday": meta.group(2),
            "title": title, "source_raw": meta.group(3).strip(),
            "original_text": parts["insight"], "deep_interpretation": parts["deep"],
            "meditation_guide": parts["guide"], "life_practice": parts["practice"],
        })
    assert [x["day"] for x in days] == list(range(1, DAYS_IN_MONTH[month - 1] + 1)), \
        f"{path.name}: 天数不连续 {[x['day'] for x in days]}"

    # 月度导语：文件第一段主题句 + 介绍段（到第一个 --- 为止）
    intro = text[: text.index("\n---")].strip()
    theme = re.search(r"### \*\*【(.+?月)主题[：:](.+?)】\*\*", text)
    assert theme, f"{path.name}: 找不到月主题标题"
    # Mike 老师的月度寄语：从标题到下一条分隔线（有的月份是引用块，有的是普通段落）
    msg = re.search(r"\*\*Mike 老师的月度寄语[：:]\*\*\s*\n(.+?)\n-{3,}\s*\n", text, re.S)
    assert msg, f"{path.name}: 找不到月度寄语"
    assert "### " not in msg.group(1), f"{path.name}: 月度寄语越界到了正文"
    message = "\n".join(re.sub(r"^>\s?", "", l) for l in msg.group(1).strip().split("\n"))
    message = message.replace("**", "").strip().strip("“”\"")
    assert len(message) > 200, f"{path.name}: 月度寄语过短"
    return {"month": month, "theme": theme.group(2).strip(), "intro": intro,
            "monthly_message": message, "days": days}


def parse_outline(src: Path):
    """总纲表格里每月的「本月炼金脉络」→ {月份: 脉络}"""
    text = next(src.glob("00-*.md")).read_text(encoding="utf-8")
    out = {}
    for line in text.splitlines():
        cells = [c.strip() for c in line.split("|")]
        if len(cells) >= 8 and re.fullmatch(r"\d{1,2} 月", cells[2]):
            out[int(cells[2].split()[0])] = cells[5]
    assert sorted(out) == list(range(1, 13)), f"总纲表格月份不全：{sorted(out)}"
    return out


def main():
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SRC
    months = []
    for m in range(1, 13):
        files = sorted(src.glob(f"{m:02d}-*.md"))
        assert len(files) == 1, f"{m}月文稿应当恰好 1 份，找到 {len(files)}"
        months.append(parse_month(files[0], m))
    outline = parse_outline(src)
    for mo in months:
        mo["path_line"] = outline[mo["month"]]

    sources, warn_count = {}, 0
    for mo in months:
        for d in mo["days"]:
            s = build_source(d["source_raw"])
            for w in s["warnings"]:
                warn_count += 1
                print(f"[出处存疑] {d['date']} {d['source_raw']} → {w}")
            sources[d["date"][5:]] = {"text": s["text"], "links": s["links"]}
            d["source"] = {"text": s["text"], "links": s["links"]}

    total = sum(len(mo["days"]) for mo in months)
    assert total == 365, total
    OUT_DIR.mkdir(exist_ok=True)
    (OUT_DIR / "days.json").write_text(json.dumps(months, ensure_ascii=False, indent=1), encoding="utf-8")
    SOURCES_JSON.parent.mkdir(exist_ok=True)
    SOURCES_JSON.write_text(json.dumps(sources, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"解析完成：{total} 天；出处存疑 {warn_count} 处")
    print(f"  → {OUT_DIR / 'days.json'}")
    print(f"  → {SOURCES_JSON}")


if __name__ == "__main__":
    main()
