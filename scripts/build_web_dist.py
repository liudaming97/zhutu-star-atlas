# -*- coding: utf-8 -*-
"""构建可直接上传 Cloudflare Pages / Netlify / GitHub Pages 的根级纯静态 PWA 发布目录 dist/"""
import os
import shutil

DIST = 'dist'
V2_NEEDED = {'cards.css', 'planner.css', 'ornaments.js', 'bleed.js'}
TEXT_EXTS = {'.html', '.css', '.js', '.webmanifest'}


def rewrite_paths(text: str) -> str:
    return (
        text.replace('../assets/', './assets/')
            .replace('../v2-showcase/', './v2-showcase/')
    )


def main():
    if os.path.exists(DIST):
        shutil.rmtree(DIST)
    os.makedirs(os.path.join(DIST, 'v2-showcase'), exist_ok=True)
    os.makedirs(os.path.join(DIST, 'assets'), exist_ok=True)
    os.makedirs(os.path.join(DIST, 'icons'), exist_ok=True)

    count = 0
    # 1. 复制 prototype/app 根文件并自动将 ../ 相对路径归一为 ./
    for name in sorted(os.listdir('prototype/app')):
        src = os.path.join('prototype/app', name)
        if not os.path.isfile(src):
            continue
        dst = os.path.join(DIST, name)
        _, ext = os.path.splitext(name)
        if ext.lower() in TEXT_EXTS:
            txt = open(src, 'r', encoding='utf-8').read()
            with open(dst, 'w', encoding='utf-8') as f:
                f.write(rewrite_paths(txt))
        else:
            shutil.copy2(src, dst)
        count += 1

    # 2. 复制 icons/ 与 vendor/（本地化 Leaflet 等依赖，消除海外 CDN 抖动）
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
            txt = open(src, 'r', encoding='utf-8').read()
            with open(os.path.join(DIST, 'v2-showcase', name), 'w', encoding='utf-8') as f:
                f.write(rewrite_paths(txt))
            count += 1

    # 4. 复制已优化的卡面资产、WebP 主图/缩略图与核心 UI 资产（排除旧废弃贴图）
    for root_dir, _, fns in os.walk('prototype/assets'):
        rel = os.path.relpath(root_dir, 'prototype/assets')
        target_dir = os.path.join(DIST, 'assets') if rel == '.' else os.path.join(DIST, 'assets', rel)
        os.makedirs(target_dir, exist_ok=True)
        for name in sorted(fns):
            if rel == '.' and name.startswith(('map_region_', 'ui_btn_')):
                continue
            src = os.path.join(root_dir, name)
            shutil.copy2(src, os.path.join(target_dir, name))
            count += 1

    # 5. 写入 .nojekyll（确保 GitHub Pages 静态发布兼容）与 _headers（Cloudflare/Netlify 缓存头）
    open(os.path.join(DIST, '.nojekyll'), 'w', encoding='utf-8').write('')
    open(os.path.join(DIST, '_headers'), 'w', encoding='utf-8').write(
        '/assets/*\n  Cache-Control: public, max-age=2592000, immutable\n'
        '/vendor/*\n  Cache-Control: public, max-age=2592000, immutable\n'
        '/sw.js\n  Cache-Control: no-cache\n'
    )
    count += 2

    total_bytes = sum(
        os.path.getsize(os.path.join(r, fn))
        for r, _, fns in os.walk(DIST) for fn in fns
    )
    print(f'BUILT {DIST}/: {count} files, {total_bytes / 1048576:.2f} MB')


if __name__ == '__main__':
    main()
