# -*- coding: utf-8 -*-
"""
把 2027 年赛斯《个人实相的本质》12 个月度课程写进 Supabase（可重复跑，幂等）。

  课程：course_systems   system_key = seth2027_01 … seth2027_12
  每天：course_contents  按 (system_id, sequence_number) 找到就更新、没有就新增
  音频：Storage media/uploads/seth2027/meditation_2027_MM_DD.mp3 + media_resources 一行

新建的课程默认 is_active=false（学员看不到）；等网站代码上线后再用 --activate 打开。
已存在的课程不会被改 is_active，除非显式传 --activate / --deactivate。

用法（先跑 parse.py 生成 out/days.json）：
  python -X utf8 scripts/seth2027/import_db.py --dry-run
  python -X utf8 scripts/seth2027/import_db.py                 # 写课程 + 每天内容
  python -X utf8 scripts/seth2027/import_db.py --audio         # 另外上传已生成的音频
  python -X utf8 scripts/seth2027/import_db.py --activate      # 上线：12 门课对学员可见
  python -X utf8 scripts/seth2027/import_db.py --verify        # 只读核对库里内容与文稿一致

密钥读项目根 .env.local（NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY），不写进代码。
"""
import argparse
import json
import sys
import time
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
OUT = HERE / "out"
AUDIO_DIR = OUT / "audio"
BUCKET = "media"
DISPLAY_ORDER_BASE = 150  # 2026 年 12 月是 140


def load_env():
    env = {}
    for line in (REPO / ".env.local").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


ENV = load_env()
URL = ENV["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
KEY = ENV["SUPABASE_SERVICE_ROLE_KEY"]
H = {"apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}


def rest(method, path, **kw):
    headers = dict(H)
    headers.update(kw.pop("headers", {}))
    for attempt in range(5):  # 网络/代理抖动时重试；写入按 (课程, 第几天) 幂等，重试不会写重
        try:
            r = requests.request(method, f"{URL}/rest/v1/{path}", headers=headers, timeout=60, **kw)
            if r.status_code < 500:
                break
        except requests.exceptions.RequestException:
            if attempt == 4:
                raise
        time.sleep(3 * (attempt + 1))
    if r.status_code >= 300:
        raise RuntimeError(f"{method} {path} → {r.status_code}: {r.text[:300]}")
    return r.json() if r.text else None


def system_key(month):
    return f"seth2027_{month:02d}"


def audio_path(month, day):
    return f"uploads/seth2027/meditation_2027_{month:02d}_{day:02d}.mp3"


def audio_url(month, day):
    return f"{URL}/storage/v1/object/public/{BUCKET}/{audio_path(month, day)}"


def system_row(mo):
    theme, _, tagline = mo["theme"].partition("——")
    return {
        "system_key": system_key(mo["month"]),
        "title": f"2027年{mo['month']}月：{theme}",
        "description": f"{tagline}｜{mo['path_line']}",
        "structure_type": "daily_sequential",
        "display_order": DISPLAY_ORDER_BASE + (mo["month"] - 1) * 10,
        "total_units": len(mo["days"]),
        "structure_config": {"year": 2027, "month": mo["month"], "source_book": "个人实相的本质",
                             "monthly_message": mo["monthly_message"]},
    }


CONTENT_FIELDS = ["title", "original_text", "deep_interpretation", "meditation_guide", "life_practice"]


def content_row(d):
    row = {k: d[k] for k in CONTENT_FIELDS}
    row.update({"content_type": "daily_lesson", "sequence_number": d["day"], "is_published": True})
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--audio", action="store_true", help="上传已生成的音频并登记 media_resources")
    ap.add_argument("--activate", action="store_true")
    ap.add_argument("--deactivate", action="store_true")
    ap.add_argument("--verify", action="store_true")
    ap.add_argument("--month", type=int)
    a = ap.parse_args()

    months = json.loads((OUT / "days.json").read_text(encoding="utf-8"))
    if a.month:
        months = [m for m in months if m["month"] == a.month]

    existing = {s["system_key"]: s for s in rest("GET", "course_systems?select=*&system_key=like.seth2027_*")}
    stats = {"课程新建": 0, "课程更新": 0, "内容新增": 0, "内容更新": 0, "内容未变": 0,
             "音频上传": 0, "音频已在": 0, "音频缺本地文件": 0, "核对不一致": 0}

    for mo in months:
        key = system_key(mo["month"])
        row = system_row(mo)
        sys_rec = existing.get(key)

        if a.verify:
            if not sys_rec:
                print(f"[不一致] {key} 课程不存在")
                stats["核对不一致"] += 1
                continue
        elif not sys_rec:
            row["is_active"] = bool(a.activate)
            stats["课程新建"] += 1
            if a.dry_run:
                print(f"[试跑] 新建课程 {key} {row['title']}（{row['total_units']} 天）")
                continue
            sys_rec = rest("POST", "course_systems", json=row, headers={"Prefer": "return=representation"})[0]
        else:
            if a.activate:
                row["is_active"] = True
            if a.deactivate:
                row["is_active"] = False
            changed = {k: v for k, v in row.items() if sys_rec.get(k) != v}
            if changed:
                stats["课程更新"] += 1
                if not a.dry_run:
                    rest("PATCH", f"course_systems?id=eq.{sys_rec['id']}", json=changed)

        sid = sys_rec["id"]
        have = {c["sequence_number"]: c for c in rest(
            "GET", f"course_contents?select=id,sequence_number,is_published,content_type,{','.join(CONTENT_FIELDS)}"
                   f"&system_id=eq.{sid}&order=sequence_number")}
        # 日历按数组下标对日期，库里多一行/少一行都会让后面整月错位 —— 用真实行数查重
        n_rows = len(rest("GET", f"course_contents?select=id&system_id=eq.{sid}"))
        if n_rows != len(have):
            raise RuntimeError(f"{key} 库里有重复的天（{n_rows} 行 / {len(have)} 个序号），先人工清掉重复行再跑")
        if a.verify and len(have) != len(mo["days"]):
            print(f"[不一致] {key} 库里 {len(have)} 天，文稿 {len(mo['days'])} 天")
            stats["核对不一致"] += 1
        media = {}
        if have and (a.audio or a.verify):
            ids = ",".join(c["id"] for c in have.values())
            for m in rest("GET", f"media_resources?select=id,course_content_id,file_url&resource_type=eq.audio"
                                 f"&course_content_id=in.({ids})"):
                media[m["course_content_id"]] = m

        for d in mo["days"]:
            want = content_row(d)
            cur = have.get(d["day"])
            if a.verify:
                diff = [k for k in want if not cur or cur.get(k) != want[k]]
                url = audio_url(d["month"], d["day"])
                if cur and media.get(cur["id"], {}).get("file_url") != url:
                    diff.append("音频登记")
                if diff:
                    stats["核对不一致"] += 1
                    print(f"[不一致] {d['date']} {diff}")
                continue
            if not cur:
                stats["内容新增"] += 1
                if not a.dry_run:
                    want["system_id"] = sid
                    cur = rest("POST", "course_contents", json=want, headers={"Prefer": "return=representation"})[0]
            else:
                changed = {k: v for k, v in want.items() if cur.get(k) != v}
                if changed:
                    stats["内容更新"] += 1
                    if not a.dry_run:
                        rest("PATCH", f"course_contents?id=eq.{cur['id']}", json=changed)
                else:
                    stats["内容未变"] += 1

            if a.audio and cur:
                local = AUDIO_DIR / f"{d['month']:02d}-{d['day']:02d}.mp3"
                if not local.exists():
                    stats["音频缺本地文件"] += 1
                    continue
                url = audio_url(d["month"], d["day"])
                if media.get(cur["id"], {}).get("file_url") == url:
                    stats["音频已在"] += 1
                    continue
                stats["音频上传"] += 1
                if a.dry_run:
                    continue
                for attempt in range(5):  # 覆盖式上传，重试安全
                    try:
                        r = requests.post(f"{URL}/storage/v1/object/{BUCKET}/{audio_path(d['month'], d['day'])}",
                                          headers={"apikey": KEY, "Authorization": f"Bearer {KEY}",
                                                   "Content-Type": "audio/mpeg", "x-upsert": "true"},
                                          data=local.read_bytes(), timeout=180)
                        if r.status_code < 500:
                            break
                    except requests.exceptions.RequestException:
                        if attempt == 4:
                            raise
                    time.sleep(5 * (attempt + 1))
                if r.status_code >= 300:
                    raise RuntimeError(f"上传 {local.name} 失败 {r.status_code}: {r.text[:200]}")
                rest("POST", "media_resources", json={
                    "course_content_id": cur["id"], "file_name": f"2027.{d['month']}.{d['day']}.mp3",
                    "file_url": url, "file_type": "audio/mpeg", "file_size": local.stat().st_size,
                    "resource_type": "audio", "display_order": 1, "is_active": True})
        print(f"{key} 处理完", flush=True)

    print("  ".join(f"{k} {v}" for k, v in stats.items() if v))
    if a.verify:
        print("核对通过：库里内容与文稿完全一致" if not stats["核对不一致"] else "核对有出入，见上")
        sys.exit(1 if stats["核对不一致"] else 0)


if __name__ == "__main__":
    main()
