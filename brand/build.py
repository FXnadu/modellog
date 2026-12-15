"""生成候选方案预览页：把思源宋体/黑体字形转成 path 后内联进 HTML。
用法: python build.py
"""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONTS = {
    "serif": r"C:/Windows/Fonts/NotoSerifSC-VF.ttf",
    "sans": r"C:/Windows/Fonts/NotoSansSC-VF.ttf",
}
_cache = {}


def load(kind, wght):
    key = (kind, wght)
    if key not in _cache:
        f = TTFont(FONTS[kind])
        if "fvar" in f:
            f = instancer.instantiateVariableFont(f, {"wght": wght})
        _cache[key] = f
    return _cache[key]


def fmt(v):
    s = "%.2f" % v
    return s.rstrip("0").rstrip(".") if "." in s else s


def glyph(ch, kind="serif", wght=700, size=100):
    """返回 (d, (xmin, ymin, xmax, ymax))，坐标已是 SVG 的 y 向下，原点在基线左端"""
    f = load(kind, wght)
    upm = f["head"].unitsPerEm
    cmap = f.getBestCmap()
    gs = f.getGlyphSet()
    g = gs[cmap[ord(ch)]]
    s = size / upm
    bp = BoundsPen(gs)
    g.draw(TransformPen(bp, (s, 0, 0, -s, 0, 0)))
    xmin, ymin, xmax, ymax = bp.bounds
    pen = SVGPathPen(gs, ntos=fmt)
    g.draw(TransformPen(pen, (s, 0, 0, -s, 0, 0)))
    return pen.getCommands(), (xmin, ymin, xmax, ymax)


def text_group(text, kind="serif", wght=700, size=100, tracking=0.0):
    """整行文字：返回 (paths, width, bbox)"""
    f = load(kind, wght)
    upm = f["head"].unitsPerEm
    s = size / upm
    hmtx = f["hmtx"]
    cmap = f.getBestCmap()
    gs = f.getGlyphSet()
    x = 0.0
    parts = []
    bx = [1e9, 1e9, -1e9, -1e9]
    for ch in text:
        gname = cmap[ord(ch)]
        g = gs[gname]
        bp = BoundsPen(gs)
        g.draw(TransformPen(bp, (s, 0, 0, -s, x, 0)))
        if bp.bounds:
            for i, v in enumerate(bp.bounds):
                bx[i] = min(bx[i], v) if i < 2 else max(bx[i], v)
        pen = SVGPathPen(gs, ntos=fmt)
        g.draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
        parts.append(pen.getCommands())
        x += hmtx[gname][0] * s + tracking * size
    width = x - tracking * size
    return " ".join(parts), width, tuple(bx)


def placed(d, bbox, cx=None, cy=None, x=None, y=None):
    """把一个字形摆到指定位置：cx/cy 为包围盒中心，x/y 为包围盒左上角"""
    xmin, ymin, xmax, ymax = bbox
    if cx is not None:
        tx = cx - (xmin + xmax) / 2
    else:
        tx = x - xmin
    if cy is not None:
        ty = cy - (ymin + ymax) / 2
    else:
        ty = y - ymin
    return f'<path transform="translate({fmt(tx)} {fmt(ty)})" d="{d}"/>'


# ---------------------------------------------------------------- 方案 ① 抽象「年」
def nian_abstract(ink="#3a6f80", accent="#e9a93e", sw=4.4, variant="bar"):
    """年 = 一条时间轴 + 三条记录。accent: bar=最上一条记录 / dot=轴顶节点 / none"""
    axis = f'<path d="M35 13V52" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    h1 = f'<path d="M22 19.5H51" stroke="{accent if variant == "bar" else ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    h2 = f'<path d="M15 29.5H50" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    h3 = f'<path d="M12 41.5H52" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    v = f'<path d="M22 29.5V41.5" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    pie = f'<path d="M23 9.5L13.5 27" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round"/>'
    dot = f'<circle cx="35" cy="13" r="3.6" fill="{accent}"/>' if variant == "dot" else ""
    return f"<g fill=\"none\">{axis}{h1}{h2}{h3}{v}{pie}</g>{dot}"


# ---------------------------------------------------------------- 方案 ② 印章
def seal(border="paper", ink="#3a6f80", paper="#fffdf7", accent="#f2c46a", size=31.0,
         box=52, rx=5, inner=None, glyph_kind="serif", wght=700, kind="serif"):
    """box: 印章边长；inner: 边栏内缩；glyph_kind: serif=宋体原字 / abstract=抽象年"""
    o = (64 - box) / 2
    if inner is None:
        inner = box * 0.086
    b = ""
    if border == "paper":
        b = f'<rect x="{fmt(o + inner)}" y="{fmt(o + inner)}" width="{fmt(box - 2 * inner)}" height="{fmt(box - 2 * inner)}" rx="2" fill="none" stroke="{paper}" stroke-width="1.7"/>'
    elif border == "amber":
        b = f'<rect x="{fmt(o + inner)}" y="{fmt(o + inner)}" width="{fmt(box - 2 * inner)}" height="{fmt(box - 2 * inner)}" rx="2" fill="none" stroke="{accent}" stroke-width="1.7"/>'
    if glyph_kind == "serif":
        d, bbox = glyph("年", kind, wght, size)
        g = f'<g fill="{paper}">{placed(d, bbox, cx=32, cy=32.4)}</g>'
    else:
        body = nian_abstract(ink=paper, accent=accent, sw=4.2, variant="bar")
        k = size / 40.0
        g = f'<g transform="translate(32 32.4) scale({fmt(k)}) translate(-33.2 -31)">{body}</g>'
    return f'<rect x="{fmt(o)}" y="{fmt(o)}" width="{fmt(box)}" height="{fmt(box)}" rx="{rx}" fill="{ink}"/>{b}{g}'


def seal_dark(**kw):
    """深色底上的印章：底色压暗一档"""
    return seal(ink="#2c5a69", **kw)


# ---------------------------------------------------------------- 方案 ③ 书签时间轴
def bookmark(ink="#3a6f80", paper="#fffdf7", accent="#f2c46a"):
    ribbon = (
        f'<path d="M16 8a2.5 2.5 0 0 1 2.5-2.5h27A2.5 2.5 0 0 1 48 8v48l-16-11-16 11z" fill="{ink}"/>'
    )
    axis = f'<path d="M32 16V36" stroke="{paper}" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>'
    n1 = f'<circle cx="32" cy="16" r="2.7" fill="{paper}"/>'
    n2 = f'<circle cx="32" cy="26" r="2.7" fill="{paper}"/>'
    n3 = f'<circle cx="32" cy="36" r="3.2" fill="{accent}"/>'
    return ribbon + axis + n1 + n2 + n3


# ---------------------------------------------------------------- 字标
def wordmark(ink="#2b2622", muted="#7a7166", size=40.0):
    d, w, bbox = text_group("模型年鉴", "serif", 700, size, tracking=0.04)
    return d, w, bbox


def en_label(muted="#7a7166", size=11.0, tracking=0.24):
    d, w, bbox = text_group("MODELLOG", "sans", 500, size, tracking=tracking)
    return d, w, bbox


def build_html():
    nian_d, nian_bb = glyph("年", "serif", 700, 100)
    wm_d, wm_w, wm_bb = wordmark()
    en_d, en_w, en_bb = en_label()

    def sym(body):
        return f'<symbol id="{{ID}}" viewBox="0 0 64 64">{body}</symbol>'

    symbols = {
        "A1": nian_abstract(variant="bar"),
        "A2": nian_abstract(variant="dot"),
        "A3": nian_abstract(variant="none", ink="#3a6f80"),
        "A1d": nian_abstract(variant="bar", ink="#8fb6c4", accent="#f2c46a"),
        "B1": seal("paper"),
        "B2": seal("amber"),
        "B3": seal("none"),
        "B4": seal("paper", glyph_kind="abstract", size=34.0),
        "B5": seal("paper", box=56, rx=4, size=33.5),
        "B6": seal("amber", box=56, rx=4, size=33.5),
        "B7": seal("paper", box=56, rx=4, size=33.5, ink="#2c5a69"),
        "C1": bookmark(),
    }

    def lockup(mark_id, dark=False):
        ink = "#fff8e7" if dark else "#2b2622"
        muted = "#98a1ad" if dark else "#7a7166"
        wm = f'<g transform="translate(0 0)" fill="{ink}"><path d="{wm_d}"/></g>'
        en = f'<g fill="{muted}"><path d="{en_d}"/></g>'
        return f"""
        <div class="lock">
          <svg width="52" height="52" viewBox="0 0 64 64"><use href="#{mark_id}"/></svg>
          <div>
            <svg width="{fmt(wm_w)}" height="52" viewBox="0 -40 {fmt(wm_w)} 52">{wm}</svg>
            <svg width="{fmt(en_w)}" height="18" viewBox="0 -12 {fmt(en_w)} 18" style="margin-top:0">{en}</svg>
          </div>
        </div>"""

    def card(mark_id, title, desc, dark=False):
        cls = "panel dark" if dark else "panel"
        sizes = "".join(
            f'<figure><svg width="{s}" height="{s}" viewBox="0 0 64 64"><use href="#{mark_id}"/></svg>{s}</figure>'
            for s in (128, 64, 48, 32, 24, 20, 16)
        )
        return f"""
        <div class="{cls}">
          <div class="tag">{title}</div>
          <div class="row">
            <svg width="128" height="128" viewBox="0 0 64 64"><use href="#{mark_id}"/></svg>
            {lockup(mark_id, dark)}
          </div>
          <div class="sizes">{sizes}</div>
          <div class="hd">
            <svg width="26" height="26" viewBox="0 0 64 64"><use href="#{mark_id}"/></svg>
            <span class="nm">模型年鉴</span><span class="en">ModelLog</span>
            <span class="sp"></span>
            <span class="nv on">时间轴</span><span class="nv">公司</span><span class="nv">数据分析</span>
          </div>
          <p class="note">{desc}</p>
        </div>"""

    html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>ModelLog Logo · 第二轮</title>
<style>
  :root {{
    --paper:#f7f4ed; --card:#fffdf7; --ink:#2b2622; --text:#4d463e; --muted:#7a7166;
    --line:rgba(43,38,34,.13); --brand:#3a6f80; --amber:#e9a93e;
  }}
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{background:var(--paper);color:var(--text);font-family:"Inter",-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;font-size:14px;line-height:1.75;padding:36px 40px 60px}}
  h1{{font-size:22px;color:var(--ink);font-weight:700}}
  .lead{{color:var(--muted);margin-top:2px}}
  h2{{font-size:15px;color:var(--ink);margin:34px 0 12px;font-weight:700}}
  .grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}
  .panel{{border:1px solid var(--line);border-radius:14px;padding:22px;background:var(--card)}}
  .panel.dark{{background:#0c1118;border-color:rgba(255,248,231,.14)}}
  .tag{{font-size:12px;color:var(--muted);margin-bottom:14px}}
  .dark .tag{{color:#98a1ad}}
  .row{{display:flex;align-items:center;gap:26px;flex-wrap:wrap}}
  .sizes{{display:flex;align-items:flex-end;gap:18px;margin-top:20px;flex-wrap:wrap}}
  .sizes figure{{text-align:center;font-size:11px;color:var(--muted)}}
  .dark .sizes figure{{color:#98a1ad}}
  .sizes svg{{display:block;margin:0 auto 6px}}
  .lock{{display:flex;align-items:center;gap:14px}}
  .hd{{display:flex;align-items:center;gap:10px;height:60px;padding:0 18px;margin-top:20px;border:1px solid var(--line);border-radius:12px;background:var(--paper)}}
  .dark .hd{{background:#0c1118;border-color:rgba(255,248,231,.14)}}
  .hd .nm{{font-size:17px;font-weight:700;color:var(--ink)}}
  .hd .en{{font-size:12px;color:var(--muted)}}
  .dark .hd .nm{{color:#fff8e7}} .dark .hd .en{{color:#98a1ad}}
  .hd .sp{{flex:1}}
  .hd .nv{{font-size:13px;color:var(--text);padding:6px 12px;border-radius:8px}}
  .hd .nv.on{{background:var(--brand);color:#fff;font-weight:600}}
  .dark .hd .nv{{color:#d6cfc1}} .dark .hd .nv.on{{background:#8fb6c4;color:#0c1118}}
  .note{{font-size:13px;color:var(--muted);margin-top:14px}}
  .dark .note{{color:#98a1ad}}
  .vars{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}}
  .var{{border:1px solid var(--line);border-radius:12px;padding:16px;text-align:center;background:var(--card)}}
  .var.dark{{background:#0c1118;border-color:rgba(255,248,231,.14)}}
  .var p{{font-size:12px;color:var(--muted);margin-top:10px}}
  .var.dark p{{color:#98a1ad}}
  .ref{{display:flex;align-items:center;gap:24px;flex-wrap:wrap}}
</style>
</head>
<body>
<h1>ModelLog · 模型年鉴 — 第二轮方案</h1>
<p class="lead">去掉圆角方容器，形状本身即标志；字标改用思源宋体轮廓（已转 path，不依赖字体）。</p>

<div class="sec" id="s1">
<h2>① 抽象「年」＝ 一条时间轴 + 三条记录</h2>
<div class="grid">
  {card("A1", "浅色 · 纸底", "把「年」拆成一条竖轴和三条横线：竖轴是时间轴，三条横线是记录，最上面一条是琥珀色的最新收录。左上的撇和左下的短竖保留字形特征。")}
  {card("A1d", "深色 · 暮色", "深色下线条换成暮色海蓝，琥珀节点不变。")}
</div>
<div class="vars" data-v="1" style="margin-top:14px">
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#A1"/></svg><p>A1 最上一条记录为琥珀</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#A2"/></svg><p>A2 轴顶琥珀节点</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#A3"/></svg><p>A3 纯单色</p></div>
  <div class="var dark"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#A1d"/></svg><p>A1 深色</p></div>
</div>

</div>
<div class="sec" id="s2">
<h2>② 印章「年」</h2>
<div class="grid">
  {card("B1", "浅色 · 纸底", "海蓝方印 + 阴刻宋体「年」+ 纸白边栏。档案章/藏书印的路子，最贴「年鉴」这个词，也最不像 App 图标。")}
  {card("B1", "深色 · 暮色", "深色下印章底色压暗一档即可，或直接沿用海蓝。")}
</div>
<div class="vars" data-v="2" style="margin-top:14px">
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B1"/></svg><p>B1 纸白边栏</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B2"/></svg><p>B2 琥珀边栏</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B3"/></svg><p>B3 无边栏</p></div>
  <div class="var dark"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B1"/></svg><p>B1 深色</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B4"/></svg><p>B4 印内用抽象年（琥珀最新记录）</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B5"/></svg><p>B5 加大印章 56</p></div>
  <div class="var"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B6"/></svg><p>B6 加大 + 琥珀边栏</p></div>
  <div class="var dark"><svg width="96" height="96" viewBox="0 0 64 64"><use href="#B7"/></svg><p>B7 深色压暗一档</p></div>
</div>

</div>
<div class="sec" id="s3">
<h2>③ 书签时间轴</h2>
<div class="grid">
  {card("C1", "浅色 · 纸底", "书签丝带轮廓（档案/卷宗/正在读的这一卷），里面一条竖轴三个节点，最新一条是琥珀色。")}
  {card("C1", "深色 · 暮色", "书签在深色下轮廓依然清楚。")}
</div>

</div>
<div class="sec" id="s4">
<h2>字形参照（思源宋体 Bold 原字 vs 抽象版）</h2>
<div class="panel">
  <div class="ref">
    <svg width="96" height="96" viewBox="0 0 100 100"><g fill="#2b2622" transform="translate(0 96)">{placed(nian_d, nian_bb, cx=50, cy=-38)}</g></svg>
    <svg width="96" height="96" viewBox="0 0 64 64"><use href="#A1"/></svg>
    <svg width="96" height="96" viewBox="0 0 64 64"><use href="#A3"/></svg>
    <div style="font-size:13px;color:var(--muted);max-width:520px">左：思源宋体 Bold 的「年」原字；中：A1（琥珀最新记录）；右：A3（单色）。抽象版只保留 6 笔的骨架，比例按原字量取。</div>
  </div>
</div>

</div>
<script>
const only=new URLSearchParams(location.search).get("s");
if(only){{document.querySelectorAll(".sec").forEach(e=>{{if(e.id!=="s"+only)e.style.display="none"}});document.querySelector("h1").style.display="none";document.querySelector(".lead").style.display="none";}}
const v=new URLSearchParams(location.search).get("v");
if(v){{document.querySelectorAll(".grid,.note,h2").forEach(e=>e.style.display="none");document.querySelectorAll(".vars").forEach(e=>{{if(e.dataset.v!==v)e.style.display="none"}});document.querySelector("h1").style.display="none";document.querySelector(".lead").style.display="none";}}
</script>
<svg width="0" height="0" style="position:absolute"><defs>
{"".join(f'<symbol id="{k}" viewBox="0 0 64 64">{v}</symbol>' for k, v in symbols.items())}
</defs></svg>
</body>
</html>"""
    open("candidates.html", "w", encoding="utf-8").write(html)
    print("written candidates.html", "wordmark width", fmt(wm_w), "en width", fmt(en_w))


if __name__ == "__main__":
    build_html()
