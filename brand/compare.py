"""顶栏 lockup 对齐方案对比（临时预览，不改交付物）。用法: python compare.py"""
import os
import wm
from wm import Mark, layout, axis, paths, fmt, CN_ITEMS, CN_BB, CN_W, INK, SEA, AMBER

os.chdir(os.path.dirname(os.path.abspath(__file__)))
CAP = 74.05
PAPER = "#f7f4ed"


def make(c1, c2, ac, cn_color, line_color, mode, center="letter"):
    m = Mark()
    t, bb, _ = layout([
        dict(text="Model", color=c1, tracking=-0.014),
        dict(text="Log", color=c2, tracking=-0.014, gap=0.004),
    ])
    m.add(t, bb)
    x1 = bb[2]
    if mode == "full":
        ay = bb[3] + 19
        m.add(axis(bb[0], x1, ay, c2, ac, lw=3.6, nodes=wm.NODES4),
              (bb[0], ay - 7.4, x1, ay + 7.4))
    elif mode == "weak":
        ay = bb[3] + 10
        nodes = [(0.0, 4.2, False), (0.33, 4.2, False), (0.66, 4.2, False), (1.0, 5.6, True)]
        m.add(axis(bb[0], x1, ay, c2, ac, lw=2.4, nodes=nodes),
              (bb[0], ay - 5.6, x1, ay + 5.6))
    cy = -CAP / 2
    if center == "whole" and mode != "none":
        cy = (m.bb[1] + m.bb[3]) / 2
    cn_h = CAP
    k = cn_h / (CN_BB[3] - CN_BB[1])
    gap = 26.0
    lx = x1 + gap
    ly, lh = -CAP, CAP
    m.add(f'<rect x="{fmt(lx)}" y="{fmt(ly)}" width="2.4" height="{fmt(lh)}" fill="{line_color}"/>',
          (lx, ly, lx + 2.4, ly + lh))
    tx = lx + 2.4 + gap
    ty = cy - (CN_BB[1] + CN_BB[3]) / 2 * k
    m.add(f'<g transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(k)})" fill="{cn_color}">{paths(CN_ITEMS, cn_color)}</g>',
          (tx, cy - cn_h / 2, tx + CN_W * k, cy + cn_h / 2))
    return m


V = [
    ("A", "现状：完整时间轴 + 中文对齐字母中心", "full", "letter"),
    ("B", "弱化时间轴（贴近字、细线小节点）+ 中文对齐字母中心", "weak", "letter"),
    ("C", "去掉时间轴：纯字标 + 中文，完全对齐", "none", "letter"),
    ("D", "弱化时间轴 + 中文对齐「字+轴」整体中心", "weak", "whole"),
]

rows = []
for key, title, mode, center in V:
    lk = make(INK, SEA, AMBER, INK, "rgba(43,38,34,.2)", mode, center)
    big = lk.svg(120, label=title)
    mid = lk.svg(32, label=title)
    small = lk.svg(24, label=title)
    vb = lk.vb()
    rows.append(
        f'<div class="row"><div class="tag"><b>{key}</b> · {title}</div>'
        f'<div class="sizes"><div>{big}<i>120px</i></div><div>{mid}<i>32px 顶栏</i></div>'
        f'<div>{small}<i>24px 移动端</i></div></div></div>'
    )

html = f"""<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><title>lockup 对齐方案</title>
<style>*{{box-sizing:border-box;margin:0;padding:0}}
body{{background:{PAPER};padding:22px 28px;font-family:"Microsoft YaHei",sans-serif;color:{INK}}}
h1{{font-size:17px;margin-bottom:5px}}
.lead{{font-size:12px;color:#7a7166;margin-bottom:18px}}
.row{{padding:16px 0;border-bottom:1px solid rgba(43,38,34,.1)}}
.tag{{font-size:13px;margin-bottom:12px;color:#4d463e}}
.tag b{{display:inline-block;background:#3a6f80;color:#fff;width:20px;height:20px;line-height:20px;text-align:center;border-radius:4px;margin-right:6px;font-size:12px}}
.sizes{{display:flex;align-items:flex-end;gap:40px}}
.sizes>div{{display:flex;flex-direction:column;align-items:flex-start;gap:8px}}
.sizes i{{font-size:11px;color:#7a7166;font-style:normal}}
svg{{display:block}}
</style></head><body>
<h1>顶栏 lockup：中英文对齐方案对比</h1>
<p class="lead">A 现状作为参照；B 弱化时间轴；C 完全去掉时间轴；D 弱化线并把中文重心对齐「字+轴」整体。</p>
{''.join(rows)}
</body></html>"""
open("compare.html", "w", encoding="utf-8").write(html)
print("written compare.html")
