"""ModelLog 字标（logotype）候选方案 —— 名字本身就是标志。
把「时间轴」织进字标：轴线 + 节点，末端琥珀节点 = 最新收录。
用法: python word.py [light|dark]  → word-light.html / word-dark.html
"""
import os
import sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import build as B
from build import fmt, load

INK = "#2b2622"
MUTED = "#7a7166"
SEA = "#3a6f80"
AMBER = "#e9a93e"
AMBER_D = "#f2c46a"
PAPER = "#f7f4ed"
PAPER_D = "#0c1118"

S = 100.0  # 字标字号（单位）


# ---------------------------------------------------------------- 字形
import os
import sys
import wm
from wm import (INK, MUTED, SEA, AMBER, AMBER_D, PAPER, PAPER_D, S,  # noqa: F401
                run, paths, layout, axis, Mark, V, CN_ITEMS, CN_W, CN_BB, cn_svg)

def card(key, title, fn, dark=False):
    if dark:
        c1, c2, ac, bg, sub, line = "#fff8e7", "#8fb6c4", AMBER_D, PAPER_D, "#98a1ad", "rgba(255,248,231,.16)"
    else:
        c1, c2, ac, bg, sub, line = INK, SEA, AMBER, PAPER, MUTED, "rgba(43,38,34,.14)"
    m = fn(c1, c2, ac)
    steps = "".join(f'<span class="st">{m.svg(h)}<i>{h}px</i></span>' for h in (36, 26, 19, 14))
    lock = (
        f'<div class="lock">{m.svg(40)}<span class="sep" style="background:{line}"></span>'
        f'{cn_svg(25, c1)}</div>'
    )
    hdr = (
        f'<div class="hdr"><span class="b">{m.svg(24)}<span class="sep" style="background:{line}"></span>'
        f'{cn_svg(15, sub)}</span>'
        f'<span class="nav" style="color:{sub}">首页　公司　分析</span></div>'
    )
    return (
        f'<div class="card" style="background:{bg};color:{c1}">'
        f'<div class="tag" style="color:{sub}">{key} · {title}</div>'
        f'<div class="big">{m.svg(92)}</div>'
        f'<div class="row">{steps}</div>'
        f'{lock}{hdr}'
        f"</div>"
    )


mode = sys.argv[1] if len(sys.argv) > 1 else "light"

if mode == "zoom":
    # 细节放大：只放大字标本体
    rows = []
    for k, t, f in V:
        m = f(INK, SEA, AMBER)
        rows.append(
            f'<div class="z"><div class="tag">{k} · {t}</div>{m.svg(190)}'
            f'<div class="row">{"".join(m.svg(h) for h in (28, 20, 14))}</div></div>'
        )
    html = f"""<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>zoom</title>
<style>*{{box-sizing:border-box;margin:0;padding:0}}body{{background:#f7f4ed;padding:26px 30px;font-family:"Microsoft YaHei",sans-serif}}
.z{{padding:16px 0 22px;border-bottom:1px solid rgba(43,38,34,.1)}}
.tag{{font-size:12px;color:#7a7166;margin-bottom:10px}}
svg{{display:block}}
.row{{display:flex;align-items:flex-end;gap:28px;margin-top:18px}}
</style></head><body>{"".join(rows)}</body></html>"""
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    open("word-zoom.html", "w", encoding="utf-8").write(html)
    print("written word-zoom.html")
    raise SystemExit

cards = [card(k, t, f, dark=(mode == "dark")) for k, t, f in V]

html = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>ModelLog 字标候选</title>
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{background:{"#161b22" if mode == "dark" else "#e9e5dc"};font-family:"Inter","PingFang SC","Microsoft YaHei",sans-serif;padding:26px 28px 34px}}
h1{{font-size:19px;color:{"#e6e1d6" if mode == "dark" else "#2b2622"}}}
.lead{{font-size:13px;color:{"#98a1ad" if mode == "dark" else "#7a7166"};margin:6px 0 20px}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}
.card{{border-radius:10px;padding:20px 26px 18px;box-shadow:0 1px 2px rgba(0,0,0,.08)}}
.tag{{font-size:12px;letter-spacing:.03em;margin-bottom:6px}}
.big{{display:flex;align-items:center;min-height:100px}}
svg{{display:block}}
.row{{display:flex;align-items:flex-end;gap:26px;margin:10px 0 2px;flex-wrap:wrap}}
.st{{display:inline-flex;flex-direction:column;gap:6px;align-items:flex-start}}
.st i{{font-style:normal;font-size:10px;opacity:.55}}
.lock{{display:flex;align-items:center;gap:16px;margin-top:16px;padding-top:16px;border-top:1px solid rgba(128,128,128,.2)}}
.sep{{display:inline-block;width:1px;align-self:stretch;margin:2px 0}}
.hdr{{display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding:11px 16px;border-radius:8px;border:1px solid rgba(128,128,128,.22)}}
.hdr .b{{display:inline-flex;align-items:center;gap:11px}}
.nav{{font-size:13px}}
</style></head><body>
<h1>ModelLog 字标候选（{"深色底" if mode == "dark" else "浅色底"}）</h1>
<p class="lead">名字即标志：字体 × 时间轴（末端琥珀节点＝最新收录）× 与「模型年鉴」的组合</p>
<div class="grid">{''.join(cards)}</div>
</body></html>"""

os.chdir(os.path.dirname(os.path.abspath(__file__)))
open(f"word-{mode}.html", "w", encoding="utf-8").write(html)
print(f"written word-{mode}.html")
