#!/usr/bin/env python3
"""《铸途星图》内测反馈一键本地拉取脚本
用法：
  python scripts/pull_feedback.py                 # 默认拉取 status=new 待处理意见
  python scripts/pull_feedback.py --status=all    # 拉取全部意见
  python scripts/pull_feedback.py --key=你的口令   # 指定自定义管理员口令

产出目录（已加入 .gitignore，不会误提交）：
  feedback_inbox/summary.md     —— 结构化汇总（可直接交给 AI 分析并出具优化方案）
  feedback_inbox/feedback.json  —— 结构化元数据（截图已落盘为本地路径）
  feedback_inbox/images/        —— 体验者上传的压缩截图原图
"""

import argparse
import base64
import datetime
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'feedback_inbox'
IMG_DIR = OUT_DIR / 'images'
DATA_URL_RE = re.compile(r'^data:image/(webp|jpeg|jpg|png);base64,(.+)$', re.I | re.S)


def fmt_ts(ms: int) -> str:
    try:
        dt = datetime.datetime.fromtimestamp(ms / 1000.0, tz=datetime.timezone(datetime.timedelta(hours=8)))
        return dt.strftime('%Y-%m-%d %H:%M CST')
    except Exception:
        return str(ms)


def save_data_url(data_url: str, fb_id: str, idx: int) -> str:
    m = DATA_URL_RE.match(data_url or '')
    if not m:
        return ''
    ext = m.group(1).lower().replace('jpeg', 'jpg')
    raw = base64.b64decode(m.group(2))
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    fname = f'{fb_id}_{idx}.{ext}'
    (IMG_DIR / fname).write_bytes(raw)
    return f'images/{fname}'


def main() -> int:
    ap = argparse.ArgumentParser(description='拉取《铸途星图》Cloudflare D1 内测反馈到本地 feedback_inbox/')
    ap.add_argument('--base-url', default=os.environ.get('ZHUTU_BASE_URL', 'https://zhutu-star-atlas.pages.dev'))
    ap.add_argument('--key', default=os.environ.get('FEEDBACK_ADMIN_KEY', 'zhutu-damien-2026'))
    ap.add_argument('--status', default='new', choices=['new', 'triaged', 'done', 'wontfix', 'all'])
    ap.add_argument('--limit', type=int, default=200)
    ap.add_argument('--proxy', default=os.environ.get('HTTPS_PROXY') or os.environ.get('HTTP_PROXY') or '')
    args = ap.parse_args()

    qs = urllib.parse.urlencode({'status': args.status, 'limit': str(args.limit)})
    url = f"{args.base_url.rstrip('/')}/api/feedback?{qs}"

    handlers = []
    if args.proxy:
        handlers.append(urllib.request.ProxyHandler({'http': args.proxy, 'https': args.proxy}))
    opener = urllib.request.build_opener(*handlers)
    req = urllib.request.Request(url, headers={'X-Admin-Key': args.key, 'User-Agent': 'ZhutuFeedbackPuller/1.0'})

    try:
        with opener.open(req, timeout=25) as resp:
            payload = json.loads(resp.read().decode('utf-8'))
    except Exception as exc:
        print(f'[ERR] 拉取失败：{exc}', file=sys.stderr)
        return 1

    if not payload.get('ok'):
        print(f"[ERR] 服务端返回错误：{payload.get('msg') or payload}", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    items = payload.get('items') or []
    summary = payload.get('summary') or {}

    cleaned_items = []
    md_lines = [
        f"# 《铸途星图》内测反馈本地回收箱（筛选：`{args.status}`，共 {len(items)} 条）",
        f"> 拉取时间：{datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"> 分类分布：{' · '.join(f'{k}({v})' for k, v in (summary.get('byCategory') or {}).items()) or '无'}",
        f"> 环节分布：{' · '.join(f'{k}({v})' for k, v in (summary.get('byStage') or {}).items()) or '无'}",
        '',
    ]

    total_imgs = 0
    for it in items:
        fb_id = str(it.get('id') or 'FB-UNKNOWN')
        saved_imgs = []
        for idx, data_url in enumerate(it.get('screenshots') or [], start=1):
            rel = save_data_url(data_url, fb_id, idx)
            if rel:
                saved_imgs.append(rel)
                total_imgs += 1

        item_copy = dict(it)
        item_copy['screenshots'] = saved_imgs
        cleaned_items.append(item_copy)

        dev = it.get('deviceInfo') or {}
        errs = it.get('recentErrors') or []
        card_str = f"｜**目的地**：{it.get('cardTitle')} (`{it.get('cardId')}`)" if it.get('cardTitle') else ''
        md_lines.append(f"## [{fb_id}] `{it.get('status', 'new')}` · {it.get('severity')} · {it.get('category')} · {it.get('pageStage')}")
        md_lines.append(f"- **时间**：{fmt_ts(int(it.get('createdAt') or 0))}｜**体验者**：{it.get('reporter') or '匿名'}{card_str}")
        md_lines.append(f"- **终端**：{dev.get('platform', '')} `{dev.get('viewport', '')}`｜**运行时**：`{dev.get('runtime', '')}`")
        md_lines.append(f"- **反馈内容**：\n\n> {str(it.get('content') or '').replace(chr(10), chr(10) + '> ')}\n")
        if saved_imgs:
            md_lines.append('- **附带截图**：' + ' '.join(f'![{fb_id}_{i+1}]({p})' for i, p in enumerate(saved_imgs)))
        if errs:
            md_lines.append(f"- **自动捕获报错**：`{' | '.join(errs[-3:])}`")
        if it.get('devNote'):
            md_lines.append(f"- **处理备注**：{it.get('devNote')}")
        md_lines.append('')

    (OUT_DIR / 'summary.md').write_text('\n'.join(md_lines), encoding='utf-8')
    (OUT_DIR / 'feedback.json').write_text(
        json.dumps({'pulledAt': datetime.datetime.now().isoformat(), 'filter': args.status, 'summary': summary, 'items': cleaned_items}, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )

    print(f'[OK] 已拉取 {len(items)} 条反馈，落盘 {total_imgs} 张截图 -> {OUT_DIR}')
    print(f'     汇总文档：{OUT_DIR / "summary.md"}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
