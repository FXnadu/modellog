"""ModelLog 标志最终交付物生成器。
主标 = 一本摊开的年鉴（供长期查阅）+ 一条贯穿的时间轴（记录模型发布日期）+ 末端琥珀节点（最新收录）。
字标 = 模型年鉴（思源宋体 Bold 轮廓）+ MODELLOG（思源黑体 Medium 轮廓），全部转 path，不依赖字体。
用法: python make.py
"""
import os
import build as B
from build import fmt

INK = "#3a6f80"
INK_D = "#2c5a69"
PAPER = "#fffdf7"
AMBER = "#f2c46a"

# ---- 主标几何（64 网格）----
G = dict(
    w=48, t_out=16, t_gut=20, b_out=42.5, b_gut=44.7,
    hump_t=2.8, hump_b=1.4, gap=1.4,
    axis_y=30.5, axis_w=2.1, node_r=2.5,
    nodes=(0.14, 0.38, 0.62, 0.86),
    cover_w=2.3, cover_drop=2.8,
)


def geometry(g=G):
    x0 = (64 - g["w"]) / 2
    x1 = x0 + g["w"]
    gx = 32
    gl, gr = gx - g["gap"] / 2, gx + g["gap"] / 2
    k = (gx - x0) * 0.42
    ax0, ax1 = x0 + 5, x1 - 5
    return dict(x0=x0, x1=x1, gx=gx, gl=gl, gr=gr, k=k, ax0=ax0, ax1=ax1)


def page_paths(ink, g=G):
    q = geometry(g)
    x0, x1, gx, gl, gr, k = q["x0"], q["x1"], q["gx"], q["gl"], q["gr"], q["k"]
    left = (
        f'<path d="M{fmt(x0)} {fmt(g["t_out"])}C{fmt(x0 + k)} {fmt(g["t_out"] - g["hump_t"])} '
        f'{fmt(gx - k)} {fmt(g["t_gut"] - g["hump_t"])} {fmt(gl)} {fmt(g["t_gut"])}V{fmt(g["b_gut"])}'
        f'C{fmt(gx - k)} {fmt(g["b_gut"] - g["hump_b"])} {fmt(x0 + k)} {fmt(g["b_out"] - g["hump_b"])} '
        f'{fmt(x0)} {fmt(g["b_out"])}Z" fill="{ink}"/>'
    )
    right = (
        f'<path d="M{fmt(x1)} {fmt(g["t_out"])}C{fmt(x1 - k)} {fmt(g["t_out"] - g["hump_t"])} '
        f'{fmt(gx + k)} {fmt(g["t_gut"] - g["hump_t"])} {fmt(gr)} {fmt(g["t_gut"])}V{fmt(g["b_gut"])}'
        f'C{fmt(gx + k)} {fmt(g["b_gut"] - g["hump_b"])} {fmt(x1 - k)} {fmt(g["b_out"] - g["hump_b"])} '
        f'{fmt(x1)} {fmt(g["b_out"])}Z" fill="{ink}"/>'
    )
    return left + right


def cover_path(color, g=G):
    q = geometry(g)
    x0, x1, gx, k = q["x0"], q["x1"], q["gx"], q["k"]
    cy = g["b_out"] + g["cover_drop"]
    gy = g["b_gut"] + g["cover_drop"] + 1.2
    hb = g["hump_b"]
    return (
        f'<path d="M{fmt(x0 - 3)} {fmt(cy)}C{fmt(x0 + k)} {fmt(cy - hb)} {fmt(gx - k)} {fmt(gy - hb)} {fmt(gx)} {fmt(gy)}'
        f'C{fmt(gx + k)} {fmt(gy - hb)} {fmt(x1 - k)} {fmt(cy - hb)} {fmt(x1 + 3)} {fmt(cy)}" '
        f'fill="none" stroke="{color}" stroke-width="{g["cover_w"]}" stroke-linecap="round"/>'
    )


def axis_nodes(paper=PAPER, accent=AMBER, g=G, extra=False):
    q = geometry(g)
    ax0, ax1, ay = q["ax0"], q["ax1"], g["axis_y"]
    out = []
    if extra:
        out.append(
            f'<path d="M{fmt(ax0)} {fmt(ay - 7)}H{fmt(q["gx"] - 6)}M{fmt(q["gx"] + 6)} {fmt(ay - 7)}H{fmt(ax1)}'
            f'M{fmt(ax0)} {fmt(ay + 7)}H{fmt(q["gx"] - 10)}M{fmt(q["gx"] + 6)} {fmt(ay + 7)}H{fmt(ax1 - 5)}" '
            f'stroke="{paper}" stroke-opacity="0.4" stroke-width="1.7" stroke-linecap="round"/>'
        )
    out.append(
        f'<path d="M{fmt(ax0)} {fmt(ay)}H{fmt(ax1)}" stroke="{paper}" stroke-width="{g["axis_w"]}" stroke-linecap="round"/>'
    )
    n = len(g["nodes"])
    for i, t in enumerate(g["nodes"]):
        x = ax0 + (ax1 - ax0) * t
        c = accent if i == n - 1 else paper
        out.append(f'<circle cx="{fmt(x)}" cy="{fmt(ay)}" r="{fmt(g["node_r"])}" fill="{c}"/>')
    return "".join(out)


def mark(ink=INK, cover=INK_D, lines=False):
    return cover_path(cover) + page_paths(ink) + axis_nodes(extra=lines)


def mark_mono(color="currentColor"):
    """单色版：书页填色，时间轴与节点用 mask 挖空（末端节点挖大一点表示「最新」）"""
    q = geometry()
    ax0, ax1, ay = q["ax0"], q["ax1"], G["axis_y"]
    holes = [f'<path d="M{fmt(ax0)} {fmt(ay)}H{fmt(ax1)}" stroke="#000" stroke-width="{G["axis_w"]}" stroke-linecap="round"/>']
    n = len(G["nodes"])
    for i, t in enumerate(G["nodes"]):
        x = ax0 + (ax1 - ax0) * t
        r = G["node_r"] + (0.9 if i == n - 1 else 0)
        holes.append(f'<circle cx="{fmt(x)}" cy="{fmt(ay)}" r="{fmt(r)}" fill="#000"/>')
    return (
        f'  <defs><mask id="cut"><rect width="64" height="64" fill="#fff"/>{"".join(holes)}</mask></defs>\n'
        f'  <g mask="url(#cut)">\n    {cover_path(color)}\n    {page_paths(color)}\n  </g>'
    )


def svg(body, vb="0 0 64 64", label="ModelLog · 模型年鉴", comment=""):
    c = f"  <!-- {comment} -->\n" if comment else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}">\n'
        f"  <title>{label}</title>\n{c}{body}\n</svg>\n"
    )


# ---- 字标 ----
CN = dict(kind="serif", wght=700, size=30.0, tracking=0.05)
EN = dict(kind="sans", wght=500, size=10.2, tracking=0.26)


def lockup(ink=INK, cover=INK_D, text_ink="#2b2622", muted="#7a7166", lines=False, scale=1.12):
    cn_d, cn_w, cn_bb = B.text_group("模型年鉴", CN["kind"], CN["wght"], CN["size"], CN["tracking"])
    en_d, en_w, en_bb = B.text_group("MODELLOG", EN["kind"], EN["wght"], EN["size"], EN["tracking"])
    cn_h = cn_bb[3] - cn_bb[1]
    en_h = en_bb[3] - en_bb[1]
    line_gap = 6.0
    block_h = cn_h + line_gap + en_h
    cy = 32.0  # 与图形视觉中心对齐
    top = cy - block_h / 2
    cn_base = top - cn_bb[1]
    en_base = cn_base + cn_bb[3] + line_gap - en_bb[1]
    # 图形以 (32,32) 为中心放大 scale，左右边界随之变化
    left = 32 - (32 - 3.85) * scale
    right = 32 + (60.15 - 32) * scale
    x_text = right + 13.0
    total_w = x_text + max(cn_w, en_w)
    body = (
        f'  <g transform="translate(32 32) scale({fmt(scale)}) translate(-32 -32)">{mark(ink=ink, cover=cover, lines=lines)}</g>\n'
        f'  <g transform="translate({fmt(x_text)} {fmt(cn_base)})" fill="{text_ink}"><path d="{cn_d}"/></g>\n'
        f'  <g transform="translate({fmt(x_text)} {fmt(en_base)})" fill="{muted}"><path d="{en_d}"/></g>'
    )
    return svg(body, vb=f"{fmt(left - 0.5)} 9 {fmt(total_w - left + 0.5)} 46", label="ModelLog · 模型年鉴")


def write(name, content):
    open(name, "w", encoding="utf-8").write(content)
    print("written", name, len(content), "bytes")


os.chdir(os.path.dirname(os.path.abspath(__file__)))

write("modellog-mark.svg", svg("  " + mark(), comment="主标：摊开的年鉴 + 贯穿的时间轴，末端琥珀节点＝最新收录"))
write("modellog-mark-lines.svg", svg("  " + mark(lines=True), comment="扩展版：加条目线示意「信息」，用于 ≥48px 的大尺寸场合"))
write("modellog-mark-mono.svg", svg(mark_mono(), comment="单色版：跟随 currentColor，时间轴与节点挖空，用于打印/水印"))
write("modellog-lockup.svg", lockup())
write("modellog-lockup-dark.svg", lockup(ink="#3a6f80", cover="#2c5a69", text_ink="#fff8e7", muted="#98a1ad"))
write("favicon.svg", svg("  " + mark(), comment="favicon：透明底，海蓝书页在浅色/深色标签页上都可辨"))

# ---- OG 卡片 ----
og = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>ModelLog</title>
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:1200px;height:630px;overflow:hidden}}
body{{background:#f7f4ed;color:#4d463e;font-family:"Inter",-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;padding:68px 86px 0;position:relative}}
.top{{display:flex;align-items:center;gap:34px}}
.nm{{font-size:74px;font-weight:700;color:#2b2622;line-height:1.1;letter-spacing:.02em}}
.en{{font-size:22px;font-weight:500;color:#7a7166;letter-spacing:.22em;margin-top:14px}}
.desc{{text-wrap:balance;margin-top:44px;font-size:32px;line-height:1.72;color:#4d463e;max-width:1010px}}
.desc b{{color:#2b2622;font-weight:600}}
.axis{{position:absolute;left:86px;right:86px;bottom:70px;height:40px}}
.axis .ln{{position:absolute;left:0;right:0;top:11px;height:2px;background:rgba(43,38,34,.16)}}
.axis i{{position:absolute;top:5px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#f7f4ed;border:2.5px solid #7a7166}}
.axis i.on{{background:#3a6f80;border-color:#3a6f80}}
.axis i.new{{background:#e9a93e;border-color:#e9a93e}}
.axis span{{position:absolute;top:26px;font-size:16px;color:#7a7166;font-variant-numeric:tabular-nums}}
</style></head><body>
<div class="top">
  <svg width="172" height="172" viewBox="0 0 64 64" aria-hidden="true">{mark(lines=True)}</svg>
  <div><div class="nm">模型年鉴</div><div class="en">MODELLOG</div></div>
</div>
<p class="desc">2022 年底以来公开宣布过的<b>人工智能模型档案</b>，按发布时间排成一条时间轴，每条都标注来源。</p>
<div class="axis"><div class="ln"></div>
  <i style="left:0%"></i><i style="left:16%"></i><i style="left:33%"></i><i style="left:49%"></i>
  <i class="on" style="left:66%"></i><i class="on" style="left:83%"></i><i class="new" style="left:100%"></i>
  <span style="left:0">2022</span><span style="right:0">2026</span>
</div>
</body></html>"""
write("og.html", og)

# ---- apple-touch-icon：纸底满铺，避免 iOS 把透明角填黑 ----
icon = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>icon</title>
<style>*{{box-sizing:border-box;margin:0;padding:0}}html,body{{width:180px;height:180px;overflow:hidden;background:#f7f4ed}}
svg{{display:block;width:180px;height:180px}}</style></head><body>
<svg viewBox="0 0 64 64" aria-hidden="true">{mark()}</svg>
</body></html>"""
write("icon.html", icon)

print("done")
