# -*- coding: utf-8 -*-
"""构建可直接上传 Cloudflare Pages / Netlify / GitHub Pages 的根级纯静态 PWA 发布目录 dist/
Phase 2-C 升级：
1. 自动清理旧产物并跳过未跟踪历史遗留 .jpg 废图（dist/ 减重 ~5MB）
2. 自动把 269KB 的 place-pools.js 按城拆分为 dist/packs/cities/<ID>.json（~1.5KB/城，减少 99.4% 解析开销）
3. 基于全部前端代码 SHA-256 自动注入 sw.js SHELL_CACHE 版本哈希（彻底告别手工修改 v7-02！）
"""
import hashlib
import json
import os
import shutil
import subprocess

DIST = 'dist'
V2_NEEDED = {'cards.css', 'planner.css', 'ornaments.js', 'bleed.js'}
TEXT_EXTS = {'.html', '.css', '.js', '.webmanifest'}
SKIP_LEGACY_JPG = {
    'dunhuang_art.jpg', 'iceland_art.jpg', 'moganshan_art.jpg',
    'tokyo_art.jpg', 'tokyo_chroma_sakura.jpg'
}


def rewrite_paths(text: str) -> str:
    return (
        text.replace('../assets/', './assets/')
            .replace('../v2-showcase/', './v2-showcase/')
    )


def compute_code_hash() -> str:
    h = hashlib.sha256()
    for base, filt in [('prototype/app', None), ('prototype/v2-showcase', V2_NEEDED)]:
        for name in sorted(os.listdir(base)):
            if name == 'sw.js':
                continue
            if filt is not None and name not in filt:
                continue
            p = os.path.join(base, name)
            if os.path.isfile(p) and os.path.splitext(name)[1].lower() in TEXT_EXTS:
                h.update(name.encode('utf-8'))
                h.update(open(p, 'rb').read())
    return h.hexdigest()[:8]


def split_city_pools() -> int:
    src = os.path.join('prototype', 'app', 'place-pools.js')
    if not os.path.isfile(src):
        return 0
    raw = open(src, 'r', encoding='utf-8').read()
    marker = 'window.ATLAS_PLACE_POOLS = '
    idx = raw.find(marker)
    if idx < 0:
        return 0
    payload = raw[idx + len(marker):].strip().rstrip(';').strip()
    data = json.loads(payload)
    out_dir = os.path.join(DIST, 'packs', 'cities')
    os.makedirs(out_dir, exist_ok=True)
    n = 0
    for cid, places in data.items():
        if not isinstance(places, list):
            continue
        dst = os.path.join(out_dir, f'{cid}.json')
        with open(dst, 'w', encoding='utf-8') as f:
            json.dump(places, f, ensure_ascii=False, separators=(',', ':'))
        n += 1
    return n


def try_vite_build() -> bool:
    if os.environ.get('ZHUTU_NO_VITE') == '1':
        return False
    if not (os.path.isfile('package.json') and os.path.isfile('vite.config.ts')):
        return False
    pm = shutil.which('npm') or shutil.which('pnpm')
    if not pm:
        return False
    pm_name = os.path.basename(pm).lower()
    if not os.path.isdir('node_modules'):
        install_cmd = [pm, 'install', '--no-frozen-lockfile'] if 'pnpm' in pm_name else [pm, 'install', '--no-audit', '--no-fund']
        print(f'[build_web_dist] Installing Node deps via {pm_name}...', flush=True)
        r_in = subprocess.run(install_cmd)
        if r_in.returncode != 0:
            print('[build_web_dist] Node install failed, falling back to Python static build', flush=True)
            return False
    build_cmd = [pm, 'run', 'build']
    print(f'[build_web_dist] Running Vite + Preact + TS + Workbox build via {pm_name}...', flush=True)
    r_b = subprocess.run(build_cmd)
    if r_b.returncode == 0 and os.path.isfile(os.path.join(DIST, 'index.html')):
        total_bytes = sum(
            os.path.getsize(os.path.join(r, fn))
            for r, _, fns in os.walk(DIST) for fn in fns
        )
        print(f'BUILT {DIST}/ via Vite+Workbox: {total_bytes / 1048576:.2f} MB', flush=True)
        return True
    print('[build_web_dist] Vite build failed, falling back to Python static build', flush=True)
    return False


def main():
    if try_vite_build():
        return
    os.makedirs(os.path.join(DIST, 'v2-showcase'), exist_ok=True)
    os.makedirs(os.path.join(DIST, 'assets'), exist_ok=True)
    os.makedirs(os.path.join(DIST, 'icons'), exist_ok=True)
    for old_jpg in SKIP_LEGACY_JPG:
        p_old = os.path.join(DIST, 'assets', old_jpg)
        if os.path.isfile(p_old):
            try: os.remove(p_old)
            except OSError: pass

    build_hash = compute_code_hash()
    count = 0

    # 1. 复制 prototype/app 根文件并自动将 ../ 相对路径归一为 ./，同时自动注入 sw.js 构建哈希
    for name in sorted(os.listdir('prototype/app')):
        src = os.path.join('prototype/app', name)
        if not os.path.isfile(src):
            continue
        dst = os.path.join(DIST, name)
        _, ext = os.path.splitext(name)
        if ext.lower() in TEXT_EXTS:
            txt = rewrite_paths(open(src, 'r', encoding='utf-8').read())
            if name == 'sw.js':
                import re
                txt = re.sub(r"const SHELL_CACHE = '[^']+';", f"const SHELL_CACHE = 'zhutu-shell-{build_hash}';", txt, count=1)
            with open(dst, 'w', encoding='utf-8') as f:
                f.write(txt)
        else:
            shutil.copy2(src, dst)
        count += 1

    # 2. 复制 icons/ 与 vendor/
    for sub in ('icons', 'vendor'):
        src_dir = os.path.join('prototype/app', sub)
        if os.path.isdir(src_dir):
            dst_dir = os.path.join(DIST, sub)
            os.makedirs(dst_dir, exist_ok=True)
            for name in sorted(os.listdir(src_dir)):
                p = os.path.join(src_dir, name)
                if os.path.isfile(p):
                    shutil.copy2(p, os.path.join(dst_dir, name))
                    count += 1

    # 3. 复制 v2-showcase 必需样式与脚本
    for name in sorted(V2_NEEDED):
        src = os.path.join('prototype/v2-showcase', name)
        if os.path.isfile(src):
            txt = rewrite_paths(open(src, 'r', encoding='utf-8').read())
            with open(os.path.join(DIST, 'v2-showcase', name), 'w', encoding='utf-8') as f:
                f.write(txt)
            count += 1

    # 4. 复制已优化的 WebP 卡面与核心 UI 资产（排除历史遗留废 .jpg）
    for root_dir, _, fns in os.walk('prototype/assets'):
        rel = os.path.relpath(root_dir, 'prototype/assets')
        target_dir = os.path.join(DIST, 'assets') if rel == '.' else os.path.join(DIST, 'assets', rel)
        os.makedirs(target_dir, exist_ok=True)
        for name in sorted(fns):
            if rel == '.' and (name.startswith(('map_region_', 'ui_btn_')) or name in SKIP_LEGACY_JPG):
                continue
            src = os.path.join(root_dir, name)
            shutil.copy2(src, os.path.join(target_dir, name))
            count += 1

    # 5. 按城拆分 269KB place-pools.js 为 ~1.5KB/城独立 JSON 分片
    shards = split_city_pools()
    count += shards

    # 6. 写入 .nojekyll 与 _headers（长效静态缓存）
    open(os.path.join(DIST, '.nojekyll'), 'w', encoding='utf-8').write('')
    open(os.path.join(DIST, '_headers'), 'w', encoding='utf-8').write(
        '/assets/*\n  Cache-Control: public, max-age=2592000, immutable\n'
        '/vendor/*\n  Cache-Control: public, max-age=2592000, immutable\n'
        '/packs/cities/*\n  Cache-Control: public, max-age=604800\n'
        '/sw.js\n  Cache-Control: no-cache\n'
    )
    count += 2

    total_bytes = sum(
        os.path.getsize(os.path.join(r, fn))
        for r, _, fns in os.walk(DIST) for fn in fns
    )
    print(f'BUILT {DIST}/: {count} files ({shards} city shards, sw hash={build_hash}), {total_bytes / 1048576:.2f} MB')


if __name__ == '__main__':
    main()
