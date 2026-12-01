# -*- coding: utf-8 -*-
"""一键打包可发送微信的精简版《铸途星图-预览版.zip》（不含未使用的冗余资源，顶层带双击入口）"""
import os
import zipfile

OUT_ZIP = '铸途星图-预览版.zip'
ROOT_DIR = '铸途星图-预览版'

LAUNCHER_HTML = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="0; url=./app/index.html" />
  <title>正在打开《铸途星图》...</title>
  <style>
    body { background: #12100d; color: #f3ead8; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
           display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    a { color: #f6d57e; }
  </style>
</head>
<body>
  <p>正在打开《铸途星图》… 如未自动跳转，请点击 <a href="./app/index.html">进入星图</a></p>
</body>
</html>
"""

V2_NEEDED = {'cards.css', 'planner.css', 'ornaments.js', 'bleed.js'}


def main():
    count = 0
    with zipfile.ZipFile(OUT_ZIP, 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f'{ROOT_DIR}/双击打开-铸途星图.html', LAUNCHER_HTML.encode('utf-8'))
        count += 1

        for f in sorted(os.listdir('prototype/app')):
            fp = os.path.join('prototype/app', f)
            if os.path.isfile(fp):
                zf.write(fp, f'{ROOT_DIR}/app/{f}')
                count += 1

        icon_dir = 'prototype/app/icons'
        if os.path.isdir(icon_dir):
            for f in sorted(os.listdir(icon_dir)):
                fp = os.path.join(icon_dir, f)
                if os.path.isfile(fp):
                    zf.write(fp, f'{ROOT_DIR}/app/icons/{f}')
                    count += 1

        for f in sorted(V2_NEEDED):
            fp = os.path.join('prototype/v2-showcase', f)
            if os.path.isfile(fp):
                zf.write(fp, f'{ROOT_DIR}/v2-showcase/{f}')
                count += 1

        for f in sorted(os.listdir('prototype/assets')):
            if f.startswith('map_region_') or f.startswith('ui_btn_'):
                continue
            fp = os.path.join('prototype/assets', f)
            if os.path.isfile(fp):
                zf.write(fp, f'{ROOT_DIR}/assets/{f}')
                count += 1

    sz_mb = os.path.getsize(OUT_ZIP) / (1024 * 1024)
    print(f'CREATED {OUT_ZIP}: {count} files, {sz_mb:.2f} MB')


if __name__ == '__main__':
    main()
