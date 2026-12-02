# -*- coding: utf-8 -*-
"""《铸途星图》阶段 A 资产极致瘦身脚本：
1. 清理历史废弃贴图（map_region_*.jpg / ui_btn_*.jpg）
2. 批量将 prototype/assets/ 下卡面与 UI 资产转为高压缩比 WebP（同时为卡面产出 340px 缩略图至 assets/thumbs/）
3. 自动同步更新 prototype/app 与 prototype/v2-showcase 中的 ../assets/*.jpg|.png 引用为 .webp
"""
import os
import re
from pathlib import Path
from PIL import Image

ASSETS = Path('prototype/assets')
THUMBS = ASSETS / 'thumbs'
SKIP_LEGACY = ('map_region_', 'ui_btn_')
UI_PREFIXES = ('craft_', 'world_map_', 'ui_')


def resize_max_w(img: Image.Image, max_w: int) -> Image.Image:
    if img.width <= max_w:
        return img
    h = max(1, round(img.height * (max_w / img.width)))
    return img.resize((max_w, h), Image.Resampling.LANCZOS)


def main():
    THUMBS.mkdir(parents=True, exist_ok=True)
    before_bytes = sum(p.stat().st_size for p in ASSETS.rglob('*') if p.is_file())
    removed_legacy = 0
    converted = {}

    for f in sorted(ASSETS.iterdir()):
        if not f.is_file():
            continue
        if f.name.startswith(SKIP_LEGACY):
            f.unlink()
            removed_legacy += 1
            continue
        ext = f.suffix.lower()
        if ext not in ('.jpg', '.jpeg', '.png'):
            continue

        stem = f.stem
        out_webp = ASSETS / f'{stem}.webp'
        with Image.open(f) as im:
            is_ui = f.name.startswith(UI_PREFIXES)
            if ext == '.png':
                im = im.convert('RGBA')
                if stem.startswith('craft_frame_'):
                    im = resize_max_w(im, 820)
                elif stem.startswith('craft_crown_'):
                    im = resize_max_w(im, 640)
                elif stem.startswith('craft_btn_'):
                    im = resize_max_w(im, 560)
                im.save(out_webp, 'WEBP', quality=88, method=6)
            else:
                im = im.convert('RGB')
                if stem == 'world_map_parchment':
                    main_im = resize_max_w(im, 1600)
                    main_im.save(out_webp, 'WEBP', quality=78, method=5)
                elif is_ui:
                    main_im = resize_max_w(im, 760)
                    main_im.save(out_webp, 'WEBP', quality=82, method=5)
                else:
                    main_im = resize_max_w(im, 640)
                    main_im.save(out_webp, 'WEBP', quality=74, method=5)
                    th_im = resize_max_w(im, 280)
                    th_im.save(THUMBS / f'{stem}.webp', 'WEBP', quality=66, method=5)

        converted[f.name] = out_webp.name
        f.unlink()

    # 同步更新前端代码里的 ../assets/xxx.(jpg|png) 引用
    targets = list(Path('prototype/app').glob('*')) + list(Path('prototype/v2-showcase').glob('*'))
    pat = re.compile(r'(\.\./assets/)([A-Za-z0-9_\-$\{\}\.]+\.(?:jpg|jpeg|png))')
    updated_files = 0
    for p in targets:
        if not p.is_file() or p.suffix.lower() not in ('.js', '.css', '.html'):
            continue
        txt = p.read_text(encoding='utf-8')
        new_txt = txt
        for old_name, new_name in converted.items():
            new_txt = new_txt.replace(f'../assets/{old_name}', f'../assets/{new_name}')
        # 动态模板字符串引用：craft_frame_${...}.png / craft_crown_${...}.png
        new_txt = new_txt.replace('craft_frame_${card.tier}.png', 'craft_frame_${card.tier}.webp')
        new_txt = new_txt.replace('craft_crown_${card.tier}.png', 'craft_crown_${card.tier}.webp')
        new_txt = new_txt.replace('craft_frame_${t}.png', 'craft_frame_${t}.webp')
        new_txt = new_txt.replace('craft_crown_${t}.png', 'craft_crown_${t}.webp')
        if new_txt != txt:
            p.write_text(new_txt, encoding='utf-8')
            updated_files += 1

    after_bytes = sum(p.stat().st_size for p in ASSETS.rglob('*') if p.is_file())
    thumbs_count = len(list(THUMBS.glob('*.webp')))
    thumbs_bytes = sum(p.stat().st_size for p in THUMBS.glob('*.webp'))
    print(f'Removed legacy files: {removed_legacy}')
    print(f'Converted to WebP: {len(converted)} files (updated {updated_files} code files)')
    print(f'Generated thumbs: {thumbs_count} files ({thumbs_bytes/1048576:.2f} MB, avg {thumbs_bytes/max(1,thumbs_count)/1024:.1f} KB)')
    print(f'prototype/assets total: {before_bytes/1048576:.2f} MB -> {after_bytes/1048576:.2f} MB (saved {(1 - after_bytes/max(1,before_bytes))*100:.1f}%)')


if __name__ == '__main__':
    main()
