"""ModelLog 字标核心库：字形导出（思源宋体/黑体 → path）、时间轴、字标方案。
word.py（候选对比）与 logo.py（最终交付物）都从这里取。
"""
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
def run(text, kind="serif", wght=700, size=S, tracking=0.0, kern=None):
    """逐字导出 path。kern: {(前字, 后字): 额外间距（em）}"""
    f = load(kind, wght)
    upm = f["head"].unitsPerEm
    s = size / upm
    cmap = f.getBestCmap()
    gs = f.getGlyphSet()
    hmtx = f["hmtx"]
    kern = kern or {}
    x = 0.0
    items = []
    prev = None
    for ch in text:
        if prev is not None:
            x += kern.get((prev, ch), 0.0) * size
        gname = cmap[ord(ch)]
        g = gs[gname]
        pen = SVGPathPen(gs, ntos=fmt)
        g.draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        bp = BoundsPen(gs)
        g.draw(TransformPen(bp, (s, 0, 0, -s, x, 0)))
        bb = bp.bounds or (x, 0, x, 0)
        items.append(dict(ch=ch, d=pen.getCommands(), x=x, adv=hmtx[gname][0] * s, bb=bb))
        x += hmtx[gname][0] * s + tracking * size
        prev = ch
    width = x - tracking * size
    bx = [min(i["bb"][0] for i in items), min(i["bb"][1] for i in items),
          max(i["bb"][2] for i in items), max(i["bb"][3] for i in items)]
    return items, width, tuple(bx)


def paths(items, color, x=0.0, y=0.0):
    body = "".join(f'<path transform="translate({fmt(x)} {fmt(y)})" d="{i["d"]}"/>' for i in items)
    return f'<g fill="{color}">{body}</g>'


def layout(parts):
    """parts: [{text, kind, wght, tracking, color, gap, kern}] → (svg, bbox, 每个字的绝对包围盒)"""
    x = 0.0
    out = []
    bb = [1e9, 1e9, -1e9, -1e9]
    boxes = []
    for p in parts:
        items, w, b = run(p["text"], p.get("kind", "serif"), p.get("wght", 700), S,
                          p.get("tracking", -0.012), p.get("kern"))
        x += p.get("gap", 0.0) * S
        out.append(paths(items, p["color"], x=x))
        for i in items:
            boxes.append((i["ch"], x + i["bb"][0], i["bb"][1], x + i["bb"][2], i["bb"][3]))
        bb[0] = min(bb[0], x + b[0])
        bb[1] = min(bb[1], b[1])
        bb[2] = max(bb[2], x + b[2])
        bb[3] = max(bb[3], b[3])
        x += w
    return "".join(out), tuple(bb), boxes


# ---------------------------------------------------------------- 时间轴
def axis(x0, x1, y, color, accent, lw=3.6, nodes=(), ticks=0, gap=None, tick_color=None):
    """nodes: [(t, r, 是否琥珀)]；t 为 0~1 的轴上位置；gap: (a,b) 区间断开（给降部让路）"""
    w = x1 - x0
    out = []
    if gap:
        a, b = gap
        d = f"M{fmt(x0)} {fmt(y)}H{fmt(x0 + w * a)}M{fmt(x0 + w * b)} {fmt(y)}H{fmt(x1)}"
    else:
        d = f"M{fmt(x0)} {fmt(y)}H{fmt(x1)}"
    out.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{fmt(lw)}" stroke-linecap="round"/>')
    if ticks:
        tc = tick_color or color
        major = max(1, ticks // 6)
        for i in range(ticks + 1):
            t = i / ticks
            if gap and gap[0] + 0.004 < t < gap[1] - 0.004:
                continue
            h = 8.0 if i % major == 0 else 4.2
            x = x0 + w * t
            out.append(
                f'<path d="M{fmt(x)} {fmt(y + lw / 2 + 2.6)}v{fmt(h)}" fill="none" stroke="{tc}" '
                f'stroke-opacity="0.5" stroke-width="{fmt(lw * 0.52)}" stroke-linecap="round"/>'
            )
    for t, r, is_new in nodes:
        x = x0 + w * t
        c = accent if is_new else color
        out.append(f'<circle cx="{fmt(x)}" cy="{fmt(y)}" r="{fmt(r)}" fill="{c}"/>')
    return "".join(out)


NODES4 = [(0.0, 5.6, False), (0.33, 5.6, False), (0.66, 5.6, False), (1.0, 7.4, True)]


class Mark:
    """字标 = 文字 + 附加图形；自动算 viewBox"""

    def __init__(self):
        self.body = []
        self.bb = [1e9, 1e9, -1e9, -1e9]

    def add(self, svg, bb):
        self.body.append(svg)
        for i in range(2):
            self.bb[i] = min(self.bb[i], bb[i])
            self.bb[i + 2] = max(self.bb[i + 2], bb[i + 2])

    def vb(self, pad=9.0):
        x0, y0, x1, y1 = self.bb
        return (x0 - pad, y0 - pad, (x1 - x0) + 2 * pad, (y1 - y0) + 2 * pad)

    def inner(self):
        return "".join(self.body)

    def svg(self, h_px, label="ModelLog", pad=9.0):
        vx, vy, vw, vh = self.vb(pad)
        w_px = h_px * vw / vh
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{w_px:.1f}" height="{h_px}" '
            f'viewBox="{fmt(vx)} {fmt(vy)} {fmt(vw)} {fmt(vh)}" role="img" aria-label="{label}">'
            f'{self.inner()}</svg>'
        )

    def file(self, label="ModelLog", comment="", pad=9.0):
        vx, vy, vw, vh = self.vb(pad)
        c = f"  <!-- {comment} -->\n" if comment else ""
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(vx)} {fmt(vy)} {fmt(vw)} {fmt(vh)}" '
            f'role="img" aria-label="{label}">\n  <title>{label}</title>\n{c}{self.inner()}\n</svg>\n'
        )


# ---------------------------------------------------------------- 字标方案
def w1(c1, c2, ac):
    """宋体 Bold · Model 墨 / Log 海蓝 · 字下时间轴（定稿）"""
    m = Mark()
    t, bb, _ = layout([
        dict(text="Model", color=c1, tracking=-0.014),
        dict(text="Log", color=c2, tracking=-0.014, gap=0.004),
    ])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    m.add(axis(x0, x1, ay, c2, ac, lw=3.6, nodes=NODES4), (x0, ay - 7.4, x1, ay + 7.4))
    return m


def w1_mono(c1):
    """单色版：轴线、节点、字全用 currentColor；末端节点放大表示「最新」"""
    m = Mark()
    t, bb, _ = layout([dict(text="ModelLog", color=c1, tracking=-0.014)])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    nodes = [(0.0, 5.2, False), (0.33, 5.2, False), (0.66, 5.2, False), (1.0, 8.4, False)]
    m.add(axis(x0, x1, ay, c1, c1, lw=3.6, nodes=nodes), (x0, ay - 8.4, x1, ay + 8.4))
    return m


def w1_ruler(c1, c2, ac):
    """扩展版：字下时间轴带年代刻度（≥64px 的大尺寸用）"""
    m = Mark()
    t, bb, _ = layout([
        dict(text="Model", color=c1, tracking=-0.014),
        dict(text="Log", color=c2, tracking=-0.014, gap=0.004),
    ])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    m.add(axis(x0, x1, ay, c2, ac, lw=3.2, ticks=24,
               nodes=[(0.0, 5.2, False), (0.33, 5.2, False), (0.66, 5.2, False), (1.0, 7.0, True)]),
          (x0, ay - 7.0, x1, ay + 14))
    return m


def w2(c1, c2, ac):
    """宋体 Bold · 全墨 · 年代尺（刻度）"""
    m = Mark()
    t, bb, _ = layout([dict(text="ModelLog", color=c1, tracking=-0.014)])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    m.add(axis(x0, x1, ay, c2, ac, lw=3.2, ticks=24,
               nodes=[(0.0, 5.2, False), (0.33, 5.2, False), (0.66, 5.2, False), (1.0, 7.0, True)]),
          (x0, ay - 7.0, x1, ay + 14))
    return m


def w3(c1, c2, ac):
    """字站在时间轴上（轴线贴基线，g 的降部处断开）"""
    m = Mark()
    t, bb, boxes = layout([
        dict(text="Model", color=c1, tracking=-0.014),
        dict(text="Log", color=c2, tracking=-0.014, gap=0.004),
    ])
    m.add(t, bb)
    lw = 3.8
    ay = lw / 2 + 1.2
    g = boxes[-1]
    x0, x1 = bb[0] - 6, bb[2] + 34
    w = x1 - x0
    gap = ((g[1] - 6 - x0) / w, (g[3] + 6 - x0) / w)
    m.add(axis(x0, x1, ay, c2, ac, lw=lw, gap=gap, nodes=[(0.0, 5.8, False), (1.0, 7.6, True)]),
          (x0, ay - 7.6, x1, ay + 7.6))
    return m


def w4(c1, c2, ac):
    """字重对比：Model 常规 + Log 特粗"""
    m = Mark()
    t, bb, _ = layout([
        dict(text="Model", color=c1, wght=500, tracking=-0.008),
        dict(text="Log", color=c2, wght=900, tracking=-0.022, gap=0.012),
    ])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    m.add(axis(x0, x1, ay, c2, ac, lw=3.6, nodes=NODES4), (x0, ay - 7.4, x1, ay + 7.4))
    return m


def w5(c1, c2, ac):
    """黑体 Bold · 现代"""
    m = Mark()
    t, bb, _ = layout([
        dict(text="Model", kind="sans", color=c1, tracking=-0.02),
        dict(text="Log", kind="sans", color=c2, tracking=-0.02, gap=0.004),
    ])
    m.add(t, bb)
    ay = bb[3] + 19
    x0, x1 = bb[0], bb[2]
    m.add(axis(x0, x1, ay, c2, ac, lw=3.8,
               nodes=[(0.0, 5.8, False), (0.33, 5.8, False), (0.66, 5.8, False), (1.0, 7.6, True)]),
          (x0, ay - 7.6, x1, ay + 7.6))
    return m


def w6(c1, c2, ac):
    """极简：衬线 Bold 全墨 + 末端琥珀句点（无轴线）"""
    m = Mark()
    t, bb, _ = layout([dict(text="ModelLog", color=c1, tracking=-0.014)])
    m.add(t, bb)
    r = 8.6
    cx, cy = bb[2] + 7 + r, -r + 0.6
    m.add(f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}" fill="{ac}"/>',
          (cx - r, cy - r, cx + r, cy + r))
    return m


V = [
    ("W1", "宋体 Bold · Model 墨 / Log 海蓝 · 字下时间轴", w1),
    ("W2", "宋体 Bold · 全墨 · 年代尺（刻度）", w2),
    ("W3", "字站在时间轴上（轴贴基线，g 降部断开）", w3),
    ("W4", "字重对比：Model 常规 + Log 特粗", w4),
    ("W5", "黑体 Bold · 现代", w5),
    ("W6", "极简：全墨 + 末端琥珀句点（无轴线）", w6),
]

CN_ITEMS, CN_W, CN_BB = run("模型年鉴", "serif", 700, S, tracking=0.07)


def cn_svg(h_px, color):
    vh = CN_BB[3] - CN_BB[1]
    w_px = h_px * CN_W / vh
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w_px:.1f}" height="{h_px}" '
        f'viewBox="0 {fmt(CN_BB[1])} {fmt(CN_W)} {fmt(vh)}" role="img" aria-label="模型年鉴">'
        f'{paths(CN_ITEMS, color)}</svg>'
    )


# ---------------------------------------------------------------- 紧凑标（标签页图标 / 应用图标）
def compact(c1, ac, letters="M", wght=900, kind="serif", mode="dot", box=64.0, pad=3.0,
            dot_gap=3.0, dot_r=7.5):
    """把字标的缩写放进方形画布。
    mode: dot=末端琥珀句点 / axis=字站在时间轴上（末端琥珀节点） / none=只有字母
    """
    items, w, bb = run(letters, kind, wght, S, tracking=-0.02)
    body = paths(items, c1)
    x0, y0, x1, y1 = bb
    if mode == "dot":
        r = dot_r
        cx, cy = bb[2] + dot_gap + r, -r + 0.6
        body += f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(r)}" fill="{ac}"/>'
        x1, y1 = cx + r, max(y1, cy + r)
    elif mode == "none":
        pass
    else:
        lw = 5.0
        ay = lw / 2 + 1.6
        ax0, ax1 = bb[0] - 4, bb[2] + 30
        body += axis(ax0, ax1, ay, c1, ac, lw=lw, nodes=[(0.0, 7.0, False), (1.0, 9.6, True)])
        x0, x1 = ax0, ax1
        y1 = max(y1, ay + 9.6)
    cw, ch = x1 - x0, y1 - y0
    k = min((box - 2 * pad) / cw, (box - 2 * pad) / ch)
    tx = (box - cw * k) / 2 - x0 * k
    ty = (box - ch * k) / 2 - y0 * k
    return f'<g transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(k)})">{body}</g>'


def compact_svg(c1, ac, **kw):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="ModelLog">'
        f'<title>ModelLog</title>{compact(c1, ac, **kw)}</svg>'
    )
