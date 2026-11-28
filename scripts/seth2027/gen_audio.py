# -*- coding: utf-8 -*-
"""
用豆包（火山引擎）大模型语音合成「鸡汤女」音色，生成 2027 年每日冥想引导音频。

只在本机生成 mp3（scripts/seth2027/out/audio/MM-DD.mp3），不上传；上传由 import_db.py --audio 做。
可断点续跑：已存在的 mp3 自动跳过。一天一天顺序生成，不并行（省内存、不撞接口限流）。

凭据：scripts/meditation-audit/tts/.env（DOUBAO_TTS_APPID / ACCESS_TOKEN / CLUSTER / VOICE_TYPE），不进 git。

用法：
  python -X utf8 scripts/seth2027/gen_audio.py --only 01-01          # 只生成一天
  python -X utf8 scripts/seth2027/gen_audio.py --month 1              # 只生成一个月
  python -X utf8 scripts/seth2027/gen_audio.py                         # 全年（跳过已生成的）
  python -X utf8 scripts/seth2027/gen_audio.py --text-file a.txt --out a.mp3   # 任意文本试听
"""
import argparse
import base64
import json
import re
import subprocess
import sys
import time
import uuid
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
AUDIO_DIR = OUT / "audio"
TMP_DIR = OUT / "tmp"
ENV_FILE = HERE.parent / "meditation-audit" / "tts" / ".env"
API_URL = "https://openspeech.bytedance.com/api/v1/tts"

SPEED = 0.9            # 语速：略慢于默认，冥想引导更从容（631 字 ≈ 3 分 12 秒）
PARA_GAP = 3.0         # 段落之间的静默秒数
MAX_CHARS = 300        # 单次合成字数上限


def load_env():
    env = {}
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("DOUBAO_TTS_APPID", "DOUBAO_TTS_ACCESS_TOKEN"):
        if not env.get(k):
            raise RuntimeError(f"豆包 TTS 凭据缺 {k}，请检查 {ENV_FILE}")
    env.setdefault("DOUBAO_TTS_CLUSTER", "volcano_tts")
    env.setdefault("DOUBAO_TTS_VOICE_TYPE", "zh_female_jitangnv_saturn_bigtts")
    return env


ENV = None


def synthesize(text: str, out_path: Path, speed: float) -> None:
    """合成一段文本，失败抛异常。"""
    global ENV
    ENV = ENV or load_env()
    body = {
        "app": {"appid": ENV["DOUBAO_TTS_APPID"], "token": "fake_token", "cluster": ENV["DOUBAO_TTS_CLUSTER"]},
        "user": {"uid": "user_doubao"},
        "audio": {"voice_type": ENV["DOUBAO_TTS_VOICE_TYPE"], "encoding": "mp3",
                  "speed_ratio": speed, "loudness_ratio": 1.0},
        "request": {"reqid": uuid.uuid4().hex, "text": text, "text_type": "plain", "operation": "query"},
    }
    headers = {"Content-Type": "application/json", "Authorization": f"Bearer;{ENV['DOUBAO_TTS_ACCESS_TOKEN']}"}
    last = None
    for attempt in range(4):
        try:
            r = requests.post(API_URL, json=body, headers=headers, timeout=60)
            j = r.json()
            if j.get("code") == 3000 and j.get("data"):
                out_path.write_bytes(base64.b64decode(j["data"]))
                return
            last = f"错误码 {j.get('code')}：{j.get('message')}"
            # 额度/鉴权类错误重试没用，直接抛
            if j.get("code") in (3001, 3003, 3004, 3005) or r.status_code in (401, 403):
                break
        except Exception as e:  # 网络抖动
            last = repr(e)
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"TTS 合成失败（{last}）：{text[:30]}…")


def extract_guide(meditation_guide: str) -> str:
    """只取「引导语」正文：去掉冥想主题、准备阶段、首尾引号和加粗标记。"""
    assert "**引导语：**" in meditation_guide
    text = meditation_guide.split("**引导语：**", 1)[1].strip()
    text = text.replace("**", "")
    text = re.sub(r"^[“\"]", "", text)
    text = re.sub(r"[”\"]\s*$", "", text)
    text = "\n".join(l.strip() for l in text.split("\n"))
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def split_long(text: str, max_chars: int = MAX_CHARS):
    """段落超长时按行/句切开，每块 ≤ max_chars。"""
    if len(text) <= max_chars:
        return [text]
    units = [u for u in re.split(r"(?<=[。！？…；\n])", text) if u.strip()]
    chunks, cur = [], ""
    for u in units:
        if cur and len(cur) + len(u) > max_chars:
            chunks.append(cur)
            cur = ""
        cur += u
    if cur.strip():
        chunks.append(cur)
    return [c.strip() for c in chunks]


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg 失败：" + r.stderr[-500:])


def duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    return float(r.stdout.strip())


def make_audio(guide_text: str, out_path: Path, speed: float = SPEED, gap: float = PARA_GAP) -> float:
    work = TMP_DIR / out_path.stem
    work.mkdir(parents=True, exist_ok=True)
    silence = work / "silence.mp3"
    ffmpeg("-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(gap),
           "-c:a", "libmp3lame", "-b:a", "128k", str(silence))
    files = []
    paragraphs = [p.strip() for p in re.split(r"\n\n+", guide_text) if p.strip()]
    n = 0
    for i, para in enumerate(paragraphs):
        for chunk in split_long(para):
            n += 1
            seg = work / f"seg_{n:03d}.mp3"
            if not seg.exists() or seg.stat().st_size < 1000:
                synthesize(chunk, seg, speed)
                time.sleep(0.3)
            files.append(seg)
        if i < len(paragraphs) - 1:
            files.append(silence)
    lst = work / "list.txt"
    lst.write_text("".join(f"file '{f.as_posix()}'\n" for f in files), encoding="utf-8")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = out_path.with_suffix(".part.mp3")
    # 统一重编码（24kHz 单声道），避免片段参数不一致导致拼接处爆音/时长错乱
    ffmpeg("-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "24000", "-ac", "1",
           "-c:a", "libmp3lame", "-b:a", "128k", str(tmp_out))
    tmp_out.replace(out_path)
    for f in work.iterdir():
        f.unlink()
    work.rmdir()
    return duration(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="只生成某天，如 01-01")
    ap.add_argument("--month", type=int)
    ap.add_argument("--speed", type=float, default=SPEED)
    ap.add_argument("--gap", type=float, default=PARA_GAP)
    ap.add_argument("--force", action="store_true", help="已存在也重做")
    ap.add_argument("--reverse", action="store_true", help="从月底往月初做（多开进程时与正向进程相向而行）")
    ap.add_argument("--text-file")
    ap.add_argument("--out")
    a = ap.parse_args()

    if a.text_file:
        d = make_audio(Path(a.text_file).read_text(encoding="utf-8").strip(), Path(a.out), a.speed, a.gap)
        print(f"{a.out}: {d:.0f} 秒")
        return

    months = json.loads((OUT / "days.json").read_text(encoding="utf-8"))
    days = [d for mo in months for d in mo["days"]]
    if a.only:
        days = [d for d in days if d["date"][5:] == a.only]
    if a.month:
        days = [d for d in days if d["month"] == a.month]
    if a.reverse:
        days.reverse()
    log =OUT / "audio_durations.json"
    durs = json.loads(log.read_text(encoding="utf-8")) if log.exists() else {}
    done = failed = 0
    for d in days:
        key = d["date"][5:]
        out = AUDIO_DIR / f"{key}.mp3"
        if out.exists() and not a.force:
            continue
        if (TMP_DIR / key).exists() and not a.force:
            continue  # 别的进程正在做这一天（或上次中断的残留，最后清掉 out/tmp 再补跑一遍）
        try:
            sec = make_audio(extract_guide(d["meditation_guide"]), out, a.speed, a.gap)
            durs[key] = round(sec, 1)
            log.write_text(json.dumps(durs, indent=0, sort_keys=True), encoding="utf-8")
            done += 1
            print(f"{key} {d['title']}: {sec:.0f} 秒", flush=True)
        except Exception as e:
            failed += 1
            print(f"[失败] {key}: {e}", flush=True)
            if failed >= 3:
                print("连续/累计失败 3 次，停下来等人看（多半是额度或网络）。", flush=True)
                sys.exit(1)
    print(f"本次生成 {done} 个，失败 {failed} 个；目录 {AUDIO_DIR}", flush=True)


if __name__ == "__main__":
    main()
